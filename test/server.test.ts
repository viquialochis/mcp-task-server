// End-to-end: a real MCP client talks to the server over an in-memory transport.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { expect, it } from "vitest";
import { createServer } from "../src/server.js";
import { TaskStore } from "../src/store.js";

it("exposes tools, resources and prompts over MCP", async () => {
  const [clientT, serverT] = InMemoryTransport.createLinkedPair();
  await createServer(new TaskStore(null)).connect(serverT);
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(clientT);

  const tools = (await client.listTools()).tools.map((t) => t.name);
  expect(tools).toEqual(expect.arrayContaining(["add_task", "list_tasks", "complete_task", "delete_task"]));

  await client.callTool({ name: "add_task", arguments: { title: "ship MCP server", priority: "high" } });
  const listed = await client.callTool({ name: "list_tasks", arguments: {} });
  expect(JSON.stringify(listed.content)).toContain("ship MCP server");

  const stats = await client.readResource({ uri: "tasks://stats" });
  expect(JSON.parse(stats.contents[0].text as string).open).toBe(1);

  const prompt = await client.getPrompt({ name: "plan_my_day", arguments: { hours: "4" } });
  expect(JSON.stringify(prompt.messages)).toContain("ship MCP server");
});
