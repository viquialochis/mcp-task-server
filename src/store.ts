// Task storage: a small JSON file with validation. Pure logic, easy to test.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export type Priority = "low" | "medium" | "high";
export type Status = "todo" | "done";

export interface Task {
  id: number;
  title: string;
  priority: Priority;
  status: Status;
  tags: string[];
  due?: string; // YYYY-MM-DD
  createdAt: string;
  completedAt?: string;
}

export interface NewTask {
  title: string;
  priority?: Priority;
  tags?: string[];
  due?: string;
}

export interface Filter {
  status?: Status;
  tag?: string;
  priority?: Priority;
  query?: string;
}

const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export class TaskStore {
  private tasks: Task[] = [];

  constructor(private readonly file: string | null) {
    if (file && existsSync(file)) this.tasks = JSON.parse(readFileSync(file, "utf8"));
  }

  add(input: NewTask, now = new Date()): Task {
    const title = input.title.trim();
    if (!title) throw new Error("Title cannot be empty.");
    if (input.due && !/^\d{4}-\d{2}-\d{2}$/.test(input.due)) throw new Error("due must be YYYY-MM-DD.");
    const task: Task = {
      id: Math.max(0, ...this.tasks.map((t) => t.id)) + 1,
      title,
      priority: input.priority ?? "medium",
      status: "todo",
      tags: [...new Set((input.tags ?? []).map((t) => t.toLowerCase()))],
      due: input.due,
      createdAt: now.toISOString(),
    };
    this.tasks.push(task);
    this.save();
    return task;
  }

  list(filter: Filter = {}): Task[] {
    const q = filter.query?.toLowerCase();
    return this.tasks
      .filter((t) => !filter.status || t.status === filter.status)
      .filter((t) => !filter.tag || t.tags.includes(filter.tag.toLowerCase()))
      .filter((t) => !filter.priority || t.priority === filter.priority)
      .filter((t) => !q || t.title.toLowerCase().includes(q))
      .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || (a.due ?? "9").localeCompare(b.due ?? "9"));
  }

  get(id: number): Task {
    const task = this.tasks.find((t) => t.id === id);
    if (!task) throw new Error(`Task ${id} not found.`);
    return task;
  }

  complete(id: number, now = new Date()): Task {
    const task = this.get(id);
    task.status = "done";
    task.completedAt = now.toISOString();
    this.save();
    return task;
  }

  remove(id: number): Task {
    const task = this.get(id);
    this.tasks = this.tasks.filter((t) => t.id !== id);
    this.save();
    return task;
  }

  stats(today = new Date().toISOString().slice(0, 10)) {
    const open = this.tasks.filter((t) => t.status === "todo");
    return {
      total: this.tasks.length,
      open: open.length,
      done: this.tasks.length - open.length,
      overdue: open.filter((t) => t.due && t.due < today).length,
      highPriorityOpen: open.filter((t) => t.priority === "high").length,
    };
  }

  private save(): void {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(this.file, JSON.stringify(this.tasks, null, 2));
  }
}

export function formatTask(t: Task): string {
  const box = t.status === "done" ? "[x]" : "[ ]";
  const due = t.due ? ` (due ${t.due})` : "";
  const tags = t.tags.length ? ` #${t.tags.join(" #")}` : "";
  return `${box} #${t.id} ${t.title} [${t.priority}]${due}${tags}`;
}
