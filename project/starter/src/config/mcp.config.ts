/**
 * Model Context Protocol configuration used by the code-review orchestrator.
 *
 * GitHub MCP is required to retrieve pull-request information and changed files.
 */
export const mcpServersConfig = {
  github: {
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-github'],
    env: {
      GITHUB_PERSONAL_ACCESS_TOKEN: process.env.GITHUB_TOKEN || ''
    }
  }
};
