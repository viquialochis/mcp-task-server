// MCP server definition: tools (actions), resources (readable data) and prompts (templates).
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { formatTask, TaskStore } from "./store.js";

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const priority = z.enum(["low", "medium", "high"]);

export function createServer(store: TaskStore): McpServer {
  const server = new McpServer({ name: "task-manager", version: "1.0.0" });

  // ---- Tools -------------------------------------------------------------
  server.registerTool(
    "add_task",
    {
      title: "Add task",
      description: "Create a new task. Use for anything the user wants to remember or do.",
      inputSchema: {
        title: z.string().min(1).max(200).describe("What needs to be done"),
        priority: priority.optional().describe("Defaults to medium"),
        tags: z.array(z.string().max(30)).max(10).optional(),
        due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("Due date YYYY-MM-DD"),
      },
    },
    async (args) => text(`Created: ${formatTask(store.add(args))}`),
  );

  server.registerTool(
    "list_tasks",
    {
      title: "List tasks",
      description: "List tasks sorted by priority and due date, with optional filters.",
      inputSchema: {
        status: z.enum(["todo", "done"]).optional(),
        tag: z.string().optional(),
        priority: priority.optional(),
        query: z.string().optional().describe("Text to search in titles"),
      },
      annotations: { readOnlyHint: true },
    },
    async (filter) => {
      const tasks = store.list(filter);
      return text(tasks.length ? tasks.map(formatTask).join("\n") : "No tasks match.");
    },
  );

  server.registerTool(
    "complete_task",
    {
      title: "Complete task",
      description: "Mark a task as done by its id.",
      inputSchema: { id: z.number().int().positive() },
    },
    async ({ id }) => text(`Done: ${formatTask(store.complete(id))}`),
  );

  server.registerTool(
    "delete_task",
    {
      title: "Delete task",
      description: "Permanently delete a task by its id. Confirm with the user first.",
      inputSchema: { id: z.number().int().positive() },
      annotations: { destructiveHint: true },
    },
    async ({ id }) => text(`Deleted: ${formatTask(store.remove(id))}`),
  );

  // ---- Resources ---------------------------------------------------------
  server.registerResource(
    "open-tasks",
    "tasks://open",
    { title: "Open tasks", description: "All open tasks as JSON", mimeType: "application/json" },
    async (uri) => ({ contents: [{ uri: uri.href, text: JSON.stringify(store.list({ status: "todo" }), null, 2) }] }),
  );

  server.registerResource(
    "stats",
    "tasks://stats",
    { title: "Task statistics", description: "Counts of open, done and overdue tasks", mimeType: "application/json" },
    async (uri) => ({ contents: [{ uri: uri.href, text: JSON.stringify(store.stats(), null, 2) }] }),
  );

  // ---- Prompts -----------------------------------------------------------
  server.registerPrompt(
    "plan_my_day",
    {
      title: "Plan my day",
      description: "Turn open tasks into a realistic plan for today.",
      argsSchema: { hours: z.string().describe("Hours available today, e.g. 6") },
    },
    ({ hours }) => ({
      messages: [{
        role: "user",
        content: {
          type: "text",
          text: `I have ${hours} hours today. Here are my open tasks:\n${store.list({ status: "todo" }).map(formatTask).join("\n")}\n\n` +
            "Build a time-blocked plan. Put high priority and overdue tasks first, and tell me what to postpone.",
        },
      }],
    }),
  );

  server.registerPrompt(
    "weekly_review",
    { title: "Weekly review", description: "Summarize progress and suggest next week's focus." },
    () => ({
      messages: [{
        role: "user",
        content: {
          type: "text",
          text: `Stats: ${JSON.stringify(store.stats())}\nDone:\n${store.list({ status: "done" }).map(formatTask).join("\n")}\n` +
            `Open:\n${store.list({ status: "todo" }).map(formatTask).join("\n")}\n\nWrite a short weekly review with wins, blockers and 3 priorities.`,
        },
      }],
    }),
  );

  return server;
}
