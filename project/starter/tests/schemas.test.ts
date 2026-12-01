import { describe, expect, it } from 'vitest';
import {
  CodeQualityResultSchema,
  TestCoverageResultSchema,
  RefactoringSuggestionSchema,
  ReviewReportSchema
} from '../src/types';

const codeQuality = {
  file: 'src/index.ts',
  issues: [
    {
      line: 10,
      severity: 'medium',
      category: 'maintainability',
      description: 'The function has too many responsibilities.',
      suggestion: 'Extract validation into a separate function.'
    }
  ],
  overallScore: 85,
  summary: 'The file is generally maintainable.'
};

const testCoverage = {
  file: 'src/index.ts',
  hasTests: true,
  testFiles: ['tests/index.test.ts'],
  untestedPaths: [
    {
      type: 'edge-case',
      location: 'src/index.ts:20',
      priority: 'high',
      reasoning: 'Empty input is not covered.',
      suggestedTest: 'Verify that empty input returns a validation error.'
    }
  ],
  coverageEstimate: 80,
  summary: 'Core behavior is tested, but an edge case is missing.'
};

const refactoring = {
  file: 'src/index.ts',
  suggestions: [
    {
      type: 'extract-function',
      location: 'src/index.ts:10-25',
      impact: 'medium',
      description: 'Extract input validation.',
      before: 'function processInput() { /* validation and processing */ }',
      after: 'function validateInput() {}\nfunction processInput() {}',
      benefits: 'Improves readability and testability.'
    }
  ],
  summary: 'One useful extraction is recommended.'
};

const reviewReport = {
  pullRequest: {
    owner: 'octocat',
    repo: 'Hello-World',
    number: 1
  },
  fileReviews: [
    {
      file: 'src/index.ts',
      codeQuality,
      testCoverage,
      refactorings: refactoring
    }
  ],
  summary: {
    totalFiles: 1,
    overallScore: 85,
    criticalIssues: 0,
    highPriorityTests: 1,
    refactoringOpportunities: 1
  },
  recommendations: [
    {
      priority: 'high',
      category: 'testing',
      description: 'Add coverage for empty input.',
      files: ['src/index.ts']
    }
  ],
  metadata: {
    analyzedAt: '2026-12-01T12:00:00.000Z',
    duration: 1200,
    agentVersions: {
      'code-quality-analyzer': 'inherit',
      'test-coverage-analyzer': 'inherit',
      'refactoring-suggester': 'inherit'
    }
  }
};

describe('analysis result schemas', () => {
  it('accepts valid analysis results', () => {
    expect(CodeQualityResultSchema.parse(codeQuality)).toEqual(codeQuality);
    expect(TestCoverageResultSchema.parse(testCoverage)).toEqual(testCoverage);
    expect(RefactoringSuggestionSchema.parse(refactoring)).toEqual(refactoring);
  });

  it('rejects invalid analysis results', () => {
    expect(() =>
      CodeQualityResultSchema.parse({
        ...codeQuality,
        overallScore: 101
      })
    ).toThrow();

    expect(() =>
      TestCoverageResultSchema.parse({
        ...testCoverage,
        coverageEstimate: -1
      })
    ).toThrow();

    expect(() =>
      RefactoringSuggestionSchema.parse({
        ...refactoring,
        suggestions: [
          {
            ...refactoring.suggestions[0],
            impact: 'urgent'
          }
        ]
      })
    ).toThrow();
  });
});

describe('ReviewReportSchema', () => {
  it('accepts a valid complete review report', () => {
    expect(ReviewReportSchema.parse(reviewReport)).toEqual(reviewReport);
  });

  it('rejects an invalid review report', () => {
    expect(() =>
      ReviewReportSchema.parse({
        ...reviewReport,
        pullRequest: {
          ...reviewReport.pullRequest,
          number: 'one'
        }
      })
    ).toThrow();
  });
});
