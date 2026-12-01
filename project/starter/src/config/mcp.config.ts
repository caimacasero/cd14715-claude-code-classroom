/**
 * Model Context Protocol configuration used by the code-review orchestrator.
 *
 * GitHub MCP retrieves pull-request information and changed files.
 * ESLint MCP provides linting/code-quality tooling.
 */
export const mcpServersConfig = {
  github: {
    type: 'stdio' as const,
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-github'],
    env: {
      GITHUB_PERSONAL_ACCESS_TOKEN: process.env.GITHUB_TOKEN || ''
    }
  },

  eslint: {
    type: 'stdio' as const,
    command: 'npx',
    args: ['-y', '@eslint/mcp@latest']
  }
};
