import * as dotenv from 'dotenv';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { CodeReviewOrchestrator } from './orchestrator';
import { ReportGenerator } from './utils/report-generator';

dotenv.config();

/**
 * Main entry point for the Claude Multi-Agent Code Review System
 * Usage: npm run dev -- <owner> <repo> <pr-number>
 */
async function main(): Promise<void> {
  const [owner, repo, prStr] = process.argv.slice(2);

  // Validate command-line arguments
  if (!owner || !repo || !prStr) {
    console.error(
      'Usage: npm run dev -- <owner> <repo> <pr-number>'
    );
    process.exitCode = 1;
    return;
  }

  const prNumber = Number(prStr);

  if (!Number.isInteger(prNumber) || prNumber <= 0) {
    console.error(
      `Invalid PR number: "${prStr}". PR number must be a positive integer.`
    );
    process.exitCode = 1;
    return;
  }

  // Validate Anthropic authentication
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error(
      'ANTHROPIC_API_KEY is required. In Vocareum, verify that the workspace credentials are available.'
    );
    process.exitCode = 1;
    return;
  }

  console.log('🔐 Using Anthropic API authentication');

  // Model is required by the project
  if (!process.env.ANTHROPIC_MODEL) {
    console.error(
      'ANTHROPIC_MODEL environment variable is required.'
    );
    process.exitCode = 1;
    return;
  }

  try {
    console.log(`🔍 Reviewing ${owner}/${repo} PR #${prNumber}...`);

    const orchestrator = new CodeReviewOrchestrator({
      model: process.env.ANTHROPIC_MODEL
    });

    const report = await orchestrator.reviewPullRequest(
      owner,
      repo,
      prNumber
    );

    const generator = new ReportGenerator();

    const markdown = generator.generateMarkdownReport(report);
    const html = generator.generateHTMLReport(report);
    const json = generator.generateJSONReport(report);

    const reportsDir = join(process.cwd(), 'reports');
    await mkdir(reportsDir, { recursive: true });

    const baseName = `${owner}-${repo}-pr-${prNumber}`;

    await Promise.all([
      writeFile(
        join(reportsDir, `${baseName}.md`),
        markdown,
        'utf8'
      ),
      writeFile(
        join(reportsDir, `${baseName}.html`),
        html,
        'utf8'
      ),
      writeFile(
        join(reportsDir, `${baseName}.json`),
        json,
        'utf8'
      )
    ]);

    console.log('✅ Code review completed.');
    console.log(`📁 Reports saved to: ${reportsDir}`);
    console.log(`   - ${baseName}.md`);
    console.log(`   - ${baseName}.html`);
    console.log(`   - ${baseName}.json`);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : String(error);

    console.error(`❌ Code review failed: ${message}`);
    process.exitCode = 1;
  }
}

main();
