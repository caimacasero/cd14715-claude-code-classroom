import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { REFACTORING_SUGGESTER_PROMPT } from '../prompts/index';

export const refactoringSuggester: AgentDefinition = {
  description:
    'Identifies meaningful refactoring, simplification, modernization, naming, and design improvements',
  prompt: REFACTORING_SUGGESTER_PROMPT,
  tools: [
    'Skill',
    'mcp__github__get_file_contents',
    'mcp__github__get_pull_request_files',
    'mcp__github__search_code'
  ],
  model: 'inherit'
};
