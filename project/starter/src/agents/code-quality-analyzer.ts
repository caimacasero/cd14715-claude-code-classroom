import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { CODE_QUALITY_ANALYZER_PROMPT } from '../prompts/index';

export const codeQualityAnalyzer: AgentDefinition = {
  description:
    'Analyzes changed code for security, performance, maintainability, bug risks, style, and best-practice issues',
  prompt: CODE_QUALITY_ANALYZER_PROMPT,
  tools: [
    'Skill',
    'mcp__github__get_file_contents',
    'mcp__github__get_pull_request_files',
    'mcp__github__search_code'
  ],
  model: 'inherit'
};
