import { beforeEach, describe, expect, it, vi } from 'vitest';

const { queryMock } = vi.hoisted(() => ({
  queryMock: vi.fn()
}));

vi.mock('@anthropic-ai/claude-agent-sdk', () => ({
  query: queryMock
}));

import { CodeReviewOrchestrator } from '../src/orchestrator';

const validReport = {
  pullRequest: {
    owner: 'octocat',
    repo: 'Hello-World',
    number: 1
  },
  fileReviews: [
    {
      file: 'src/index.ts',
      codeQuality: {
        file: 'src/index.ts',
        issues: [],
        overallScore: 95,
        summary: 'Code quality is good.'
      },
      testCoverage: {
        file: 'src/index.ts',
        hasTests: true,
        testFiles: ['tests/index.test.ts'],
        untestedPaths: [],
        coverageEstimate: 90,
        summary: 'Most paths are tested.'
      },
      refactorings: {
        file: 'src/index.ts',
        suggestions: [],
        summary: 'No major refactoring is required.'
      }
    }
  ],
  summary: {
    totalFiles: 1,
    overallScore: 95,
    criticalIssues: 0,
    highPriorityTests: 0,
    refactoringOpportunities: 0
  },
  recommendations: [],
  metadata: {
    analyzedAt: '2026-12-01T12:00:00.000Z',
    duration: 1000,
    agentVersions: {
      'code-quality-analyzer': 'inherit',
      'test-coverage-analyzer': 'inherit',
      'refactoring-suggester': 'inherit'
    }
  }
};

function successfulQuery(output: unknown) {
  return (async function* () {
    yield {
      type: 'result',
      subtype: 'success',
      structured_output: output
    };
  })();
}

function failedQuery(subtype: string) {
  return (async function* () {
    yield {
      type: 'result',
      subtype
    };
  })();
}

describe('CodeReviewOrchestrator', () => {
  beforeEach(() => {
    queryMock.mockReset();
  });

  describe('Configuration', () => {
    it('initializes and reviews a PR using default options', async () => {
      queryMock.mockReturnValue(successfulQuery(validReport));

      const orchestrator = new CodeReviewOrchestrator();
      const result = await orchestrator.reviewPullRequest(
        'octocat',
        'Hello-World',
        1
      );

      expect(result).toEqual(validReport);
      expect(queryMock).toHaveBeenCalledOnce();
    });

    it('passes custom model and maxTurns to the SDK query', async () => {
      queryMock.mockReturnValue(successfulQuery(validReport));

      const orchestrator = new CodeReviewOrchestrator({
        model: 'custom-test-model',
        maxTurns: 12
      });

      await orchestrator.reviewPullRequest('octocat', 'Hello-World', 1);

      const call = queryMock.mock.calls[0][0];

      expect(call.options.model).toBe('custom-test-model');
      expect(call.options.maxTurns).toBe(12);
    });
  });

  describe('reviewPullRequest', () => {
    it('builds a prompt for the requested GitHub pull request', async () => {
      queryMock.mockReturnValue(successfulQuery(validReport));

      const orchestrator = new CodeReviewOrchestrator();
      await orchestrator.reviewPullRequest('octocat', 'Hello-World', 1);

      const call = queryMock.mock.calls[0][0];

      expect(call.prompt).toContain('octocat');
      expect(call.prompt).toContain('Hello-World');
      expect(call.prompt).toContain('1');
      expect(call.options.mcpServers.github).toBeDefined();
      expect(call.options.mcpServers.eslint).toBeDefined();
    });

    it('makes all three specialized agents available', async () => {
      queryMock.mockReturnValue(successfulQuery(validReport));

      const orchestrator = new CodeReviewOrchestrator();
      await orchestrator.reviewPullRequest('octocat', 'Hello-World', 1);

      const agents = queryMock.mock.calls[0][0].options.agents;

      expect(Object.keys(agents).sort()).toEqual([
        'code-quality-analyzer',
        'refactoring-suggester',
        'test-coverage-analyzer'
      ]);
    });

    it('aggregates the structured result into a ReviewReport', async () => {
      queryMock.mockReturnValue(successfulQuery(validReport));

      const orchestrator = new CodeReviewOrchestrator();
      const result = await orchestrator.reviewPullRequest(
        'octocat',
        'Hello-World',
        1
      );

      expect(result.pullRequest).toEqual(validReport.pullRequest);
      expect(result.fileReviews).toHaveLength(1);
      expect(result.summary.totalFiles).toBe(1);
      expect(result.summary.overallScore).toBe(95);
    });

    it('rejects SDK output that does not match the Zod schema', async () => {
      queryMock.mockReturnValue(
        successfulQuery({
          ...validReport,
          summary: {
            ...validReport.summary,
            overallScore: 'invalid'
          }
        })
      );

      const orchestrator = new CodeReviewOrchestrator();

      await expect(
        orchestrator.reviewPullRequest('octocat', 'Hello-World', 1)
      ).rejects.toThrow();
    });

    it('rejects invalid pull-request coordinates before calling the SDK', async () => {
      const orchestrator = new CodeReviewOrchestrator();

      await expect(
        orchestrator.reviewPullRequest('', 'Hello-World', 1)
      ).rejects.toThrow('Repository owner is required');

      await expect(
        orchestrator.reviewPullRequest('octocat', '', 1)
      ).rejects.toThrow('Repository name is required');

      await expect(
        orchestrator.reviewPullRequest('octocat', 'Hello-World', 0)
      ).rejects.toThrow('Pull request number must be a positive integer');

      expect(queryMock).not.toHaveBeenCalled();
    });

    it('throws when the SDK returns a failure result', async () => {
      queryMock.mockReturnValue(failedQuery('error_during_execution'));

      const orchestrator = new CodeReviewOrchestrator();

      await expect(
        orchestrator.reviewPullRequest('octocat', 'Hello-World', 1)
      ).rejects.toThrow('Code review failed: error_during_execution');
    });
  });

  describe('Integration', () => {
    it.skip('reviews octocat/Hello-World PR #1 with real API credentials', async () => {
      // Manual integration case:
      // Set ANTHROPIC_API_KEY and GITHUB_TOKEN, remove `.skip`,
      // and run: npm test -- tests/orchestrator.test.ts
      const orchestrator = new CodeReviewOrchestrator();
      const result = await orchestrator.reviewPullRequest(
        'octocat',
        'Hello-World',
        1
      );

      expect(result.pullRequest).toEqual({
        owner: 'octocat',
        repo: 'Hello-World',
        number: 1
      });
    });
  });
});
