import { describe, it, expect } from 'vitest';
import { agents } from '../src/agents';
import { buildOrchestratorPrompt } from '../src/prompts';
import {
  CodeQualityResultSchema,
  TestCoverageResultSchema,
  RefactoringSuggestionSchema
} from '../src/types';

const issue = CodeQualityResultSchema.shape.issues.element.shape;
const untested = TestCoverageResultSchema.shape.untestedPaths.element.shape;
const suggestion = RefactoringSuggestionSchema.shape.suggestions.element.shape;

describe('agent definitions', () => {
  it('defines exactly the three expected subagents', () => {
    expect(Object.keys(agents).sort()).toEqual([
      'code-quality-analyzer',
      'refactoring-suggester',
      'test-coverage-analyzer'
    ]);
  });

  it.each(Object.entries(agents))('%s has a description and a real prompt', (_name, agent) => {
    expect(agent.description.length).toBeGreaterThan(20);
    expect(agent.prompt.length).toBeGreaterThan(200);
  });

  it.each(Object.entries(agents))('%s has an explicit, read-only tool list', (_name, agent) => {
    // tools undefined would mean "inherit everything", including write tools
    expect(agent.tools).toBeDefined();
    const forbidden = ['Write', 'Edit', 'MultiEdit', 'Bash'];
    for (const tool of agent.tools ?? []) {
      expect(forbidden).not.toContain(tool);
    }
  });

  it.each(Object.entries(agents))('%s can fetch PR content through the GitHub MCP', (_name, agent) => {
    // Local Read/Grep/Glob only see the starter folder, not the PR's repository
    expect((agent.tools ?? []).some((t) => t.startsWith('mcp__github__'))).toBe(true);
  });
});

describe('prompts stay in sync with the result schemas', () => {
  const cases: [string, string, readonly string[]][] = [
    ['code quality severity', agents['code-quality-analyzer'].prompt, issue.severity.options],
    ['code quality category', agents['code-quality-analyzer'].prompt, issue.category.options],
    ['test coverage type', agents['test-coverage-analyzer'].prompt, untested.type.options],
    ['test coverage priority', agents['test-coverage-analyzer'].prompt, untested.priority.options],
    ['refactoring type', agents['refactoring-suggester'].prompt, suggestion.type.options],
    ['refactoring impact', agents['refactoring-suggester'].prompt, suggestion.impact.options]
  ];

  it.each(cases)('%s values all appear in the prompt', (_label, prompt, values) => {
    for (const value of values) {
      expect(prompt).toContain(value);
    }
  });
});

describe('orchestrator prompt', () => {
  it('includes the PR coordinates and names all three subagents', () => {
    const prompt = buildOrchestratorPrompt('octocat', 'hello-world', 42);
    expect(prompt).toContain('octocat');
    expect(prompt).toContain('hello-world');
    expect(prompt).toContain('42');
    for (const name of Object.keys(agents)) {
      expect(prompt).toContain(name);
    }
  });
});