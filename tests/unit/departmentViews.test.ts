import { describe, expect, it } from "vitest";
import {
  ALL_DEPARTMENTS,
  departmentStorageKey,
  emptyDepartmentPreferences,
  filterDepartmentAgents,
  parseDepartmentPreferences,
  type DepartmentPreferences,
} from "@/lib/office/departmentViews";

const agents = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
const preferences: DepartmentPreferences = {
  version: 1,
  activeId: "research",
  views: [{ id: "research", name: "Research", agentIds: ["b", "missing"] }],
};

describe("department views", () => {
  it("defaults to all agents without changing the fleet", () => {
    expect(filterDepartmentAgents(agents, emptyDepartmentPreferences())).toEqual(agents);
    expect(filterDepartmentAgents(agents, preferences)).toEqual([agents[1]]);
    expect(agents).toHaveLength(2);
  });
  it("round-trips preferences and tolerates missing agents", () => {
    const restored = parseDepartmentPreferences(JSON.stringify(preferences));
    expect(restored).toEqual(preferences);
    expect(filterDepartmentAgents([], restored)).toEqual([]);
    expect(filterDepartmentAgents(agents, restored)).toEqual([agents[1]]);
  });
  it("recovers from invalid data and unknown active views", () => {
    expect(parseDepartmentPreferences("{")).toEqual(emptyDepartmentPreferences());
    expect(parseDepartmentPreferences(null)).toEqual(emptyDepartmentPreferences());
    const restored = parseDepartmentPreferences(JSON.stringify({
      version: 1, activeId: "gone",
      views: [null, { id: "all", name: "Invalid", agentIds: [] },
        { id: "v", name: " View ", agentIds: ["a", "a", 42] }],
    }));
    expect(restored.activeId).toBe(ALL_DEPARTMENTS);
    expect(restored.views).toEqual([{ id: "v", name: "View", agentIds: ["a"] }]);
  });
  it("scopes preferences by gateway without storing credentials or query tokens", () => {
    expect(departmentStorageKey("wss://user:pass@example.com/gateway?token=secret"))
      .toBe(departmentStorageKey("wss://example.com/gateway"));
    expect(departmentStorageKey("wss://other.example/gateway"))
      .not.toBe(departmentStorageKey("wss://example.com/gateway"));
  });
});
