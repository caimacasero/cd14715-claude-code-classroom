import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { TEST_COVERAGE_ANALYZER_PROMPT } from '../prompts/index';

export const testCoverageAnalyzer: AgentDefinition = {
  description:
    'Analyzes test coverage and identifies untested functions, branches, edge cases, and failure paths',
  prompt: TEST_COVERAGE_ANALYZER_PROMPT,
  tools: [
    'Skill',
    'mcp__github__get_file_contents',
    'mcp__github__get_pull_request_files',
    'mcp__github__search_code'
  ],
  model: 'inherit'
};
