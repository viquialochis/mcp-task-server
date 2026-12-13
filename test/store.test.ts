import { describe, expect, it } from "vitest";
import { formatTask, TaskStore } from "../src/store.js";

describe("TaskStore", () => {
  it("adds, sorts by priority and completes tasks", () => {
    const s = new TaskStore(null);
    s.add({ title: "write docs", priority: "low" });
    s.add({ title: "fix prod bug", priority: "high", tags: ["Work"] });
    expect(s.list().map((t) => t.title)).toEqual(["fix prod bug", "write docs"]);
    expect(s.list({ tag: "work" })).toHaveLength(1);
    s.complete(2);
    expect(s.list({ status: "done" })[0].id).toBe(2);
  });

  it("validates input", () => {
    const s = new TaskStore(null);
    expect(() => s.add({ title: "   " })).toThrow();
    expect(() => s.add({ title: "x", due: "tomorrow" })).toThrow();
    expect(() => s.complete(99)).toThrow("not found");
  });

  it("computes stats with overdue tasks", () => {
    const s = new TaskStore(null);
    s.add({ title: "old", due: "2020-01-01", priority: "high" });
    s.add({ title: "new", due: "2999-01-01" });
    expect(s.stats("2026-01-01")).toMatchObject({ total: 2, open: 2, overdue: 1, highPriorityOpen: 1 });
  });

  it("formats tasks for the model", () => {
    const s = new TaskStore(null);
    const t = s.add({ title: "demo", tags: ["ai"], due: "2026-12-31" });
    expect(formatTask(t)).toBe("[ ] #1 demo [medium] (due 2026-12-31) #ai");
  });
});
