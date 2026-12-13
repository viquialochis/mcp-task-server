# ✅ MCP Task Server — give any AI assistant a task manager

![CI](https://github.com/viquialochis/mcp-task-server/actions/workflows/ci.yml/badge.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![MCP](https://img.shields.io/badge/MCP-server-purple) ![License](https://img.shields.io/badge/license-MIT-green)

A [Model Context Protocol](https://modelcontextprotocol.io) server written in TypeScript.
Connect it to Claude Desktop, Claude Code, Cursor, VS Code or any MCP client and talk to your
tasks in natural language: *"add a high-priority task to renew my passport by Friday"*,
*"plan my day, I have 5 hours"*.

**Costs nothing to run**: it is a local process, and it uses no model and no API key.

## What it demonstrates

| MCP concept | Implementation |
|---|---|
| **Tools** (actions the model can take) | `add_task`, `list_tasks`, `complete_task`, `delete_task` with Zod-validated input |
| **Tool annotations** | `readOnlyHint` and `destructiveHint`, so clients know which calls need confirmation |
| **Resources** (data the model can read) | `tasks://open`, `tasks://stats` |
| **Prompts** (reusable templates) | `plan_my_day`, `weekly_review` |
| **Transport** | stdio (standard for local servers) |
| **Testing** | unit tests plus an end-to-end test with a real MCP client over an in-memory transport |

```mermaid
sequenceDiagram
    participant U as User
    participant C as MCP client (Claude, Cursor...)
    participant S as mcp-task-server
    participant F as tasks.json
    U->>C: "Add 'renew passport', high priority"
    C->>S: tools/call add_task {title, priority}
    S->>F: validate & save
    S-->>C: "Created: [ ] #3 renew passport [high]"
    C-->>U: Done ✅
```

## Quick start

```bash
git clone https://github.com/viquialochis/mcp-task-server && cd mcp-task-server
npm install && npm run build && npm test
npm run inspect     # opens the MCP Inspector to try every tool in the browser
```

### Connect to Claude Code

```bash
claude mcp add tasks -- node /absolute/path/to/mcp-task-server/dist/index.js
```

### Connect to Claude Desktop / Cursor

Add the server to the client's MCP config (`claude_desktop_config.json` or `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "tasks": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-task-server/dist/index.js"],
      "env": { "TASKS_FILE": "/absolute/path/to/tasks.json" }
    }
  }
}
```

## Security notes

- **Least privilege**: the server can only touch its own JSON file.
- **Every input is validated** with Zod schemas (length limits, date format, enums).
- **Destructive actions are annotated**, so clients can ask the user before running them.
- **Logs go to stderr**, because stdout carries the protocol.

## License
MIT
