import { codeQualityAnalyzer } from './code-quality-analyzer';
import { testCoverageAnalyzer } from './test-coverage-analyzer';
import { refactoringSuggester } from './refactoring-suggester';

export { codeQualityAnalyzer, testCoverageAnalyzer, refactoringSuggester };

/** Subagent map in the shape the SDK's `agents` option expects */
export const agents = {
  'code-quality-analyzer': codeQualityAnalyzer,
  'test-coverage-analyzer': testCoverageAnalyzer,
  'refactoring-suggester': refactoringSuggester
};