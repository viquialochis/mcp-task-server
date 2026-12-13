#!/usr/bin/env node
// Entry point: serves MCP over stdio so any MCP client can launch it.
import { homedir } from "node:os";
import { join } from "node:path";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.js";
import { TaskStore } from "./store.js";

const file = process.env.TASKS_FILE ?? join(homedir(), ".mcp-tasks", "tasks.json");
const server = createServer(new TaskStore(file));
await server.connect(new StdioServerTransport());
console.error(`task-manager MCP server running (data: ${file})`); // stderr: stdout is the protocol
