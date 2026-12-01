import { query, type AgentDefinition } from '@anthropic-ai/claude-agent-sdk';

import {
  ReviewReport,
  ReviewReportSchema,
  ReviewReportJSONSchema
} from './types/index';

import {
  codeQualityAnalyzer,
  testCoverageAnalyzer,
  refactoringSuggester
} from './agents/index';

import { buildOrchestratorPrompt } from './prompts/index';
import { mcpServersConfig } from './config/mcp.config';

/**
 * Orchestrator configuration options
 */
export interface OrchestratorOptions {
  model?: string;
  maxTurns?: number;
}

/**
 * Main Code Review Orchestrator
 * Coordinates subagents to analyze pull requests and generate comprehensive reports.
 */
export class CodeReviewOrchestrator {
  private readonly model: string;
  private readonly maxTurns: number;
  private readonly agents: Record<string, AgentDefinition>;

  constructor(options: OrchestratorOptions = {}) {
    this.model =
      options.model ||
      process.env.ANTHROPIC_MODEL ||
      'claude-sonnet-4-5-20250929';

    this.maxTurns = options.maxTurns ?? 30;

    this.agents = {
      'code-quality-analyzer': codeQualityAnalyzer,
      'test-coverage-analyzer': testCoverageAnalyzer,
      'refactoring-suggester': refactoringSuggester
    };
  }

  /**
   * Review a pull request using multi-agent analysis.
   */
  async reviewPullRequest(
    owner: string,
    repo: string,
    prNumber: number
  ): Promise<ReviewReport> {
    if (!owner.trim()) {
      throw new Error('Repository owner is required');
    }

    if (!repo.trim()) {
      throw new Error('Repository name is required');
    }

    if (!Number.isInteger(prNumber) || prNumber <= 0) {
      throw new Error('Pull request number must be a positive integer');
    }

    const prompt = buildOrchestratorPrompt(owner, repo, prNumber);

    let messageCount = 0;

    console.log(
      `[ORCHESTRATOR] Starting ${owner}/${repo} PR #${prNumber}`
    );
    console.log(`[ORCHESTRATOR] Model: ${this.model}`);
    console.log(`[ORCHESTRATOR] Maximum turns: ${this.maxTurns}`);

    for await (const message of query({
      prompt,
      options: {
        model: this.model,

        allowedTools: [
          'Task',
          'Skill',
          'mcp__github__*'
        ],

        settingSources: ['project'],

        agents: this.agents,
        mcpServers: mcpServersConfig,

        outputFormat: {
          type: 'json_schema',
          schema: ReviewReportJSONSchema
        },

        maxTurns: this.maxTurns
      }
    })) {
messageCount += 1;

if (message.type === 'system' && message.subtype === 'init') {
  console.log(
    '[MCP] Server status:',
    JSON.stringify(message.mcp_servers, null, 2)
  );
}

console.log(
  `[SDK ${messageCount}]`,
  message.type,
  'subtype' in message ? message.subtype : ''
);

      /*
       * Diagnostic logging for assistant tool calls.
       * This lets us see whether Claude is repeatedly calling
       * GitHub MCP, ESLint MCP, or subagents.
       */
      if (message.type === 'assistant') {
        const content = message.message?.content;

        console.log(
          `[ASSISTANT ${messageCount}]`,
          JSON.stringify(content)
        );

        if (Array.isArray(content)) {
          for (const block of content) {
            if (block.type === 'tool_use') {
              console.log(
                `[TOOL ${messageCount}]`,
                block.name,
                JSON.stringify(block.input)
              );
            }
          }
        }
      }

      if (message.type === 'user') {
        console.log(
          `[TOOL RESULT ${messageCount}]`,
          JSON.stringify(message.message?.content)
        );
      }

      /*
       * Successful structured result.
       */
      if (
        message.type === 'result' &&
        message.subtype === 'success' &&
        message.structured_output
      ) {
        console.log(
          `[ORCHESTRATOR] Completed after ${messageCount} SDK messages`
        );

        return ReviewReportSchema.parse(
          message.structured_output
        );
      }

      /*
       * SDK completed but reported a failure.
       */
      if (message.type === 'result') {
        console.error(
          `[ORCHESTRATOR] Failed after ${messageCount} SDK messages`
        );

        throw new Error(
          `Code review failed: ${message.subtype}`
        );
      }
    }

    throw new Error(
      `Failed to generate code review report after ${messageCount} SDK messages`
    );
  }
}