import { describe, expect, it } from "vitest";
import {
  ALL_DEPARTMENTS,
  departmentStorageKey,
  emptyDepartmentPreferences,
  filterDepartmentAgents,
  parseDepartmentPreferences,
  parseBackendDepartmentViews,
  mergeBackendDepartmentViews,
  setDepartmentBackendSync,
  type DepartmentPreferences,
} from "@/lib/office/departmentViews";

const agents = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
const preferences: DepartmentPreferences = {
  version: 1,
  activeId: "research",
  views: [{ id: "research", name: "Research", agentIds: ["b", "missing"] }],
};

describe("department views", () => {
  it("only applies validated backend views after opting in", () => {
    const backend = parseBackendDepartmentViews({
      views: [{ id: "soc", name: "SOC", agentIds: ["a", "a"] }],
    });
    expect(backend).toEqual([{ id: "backend:soc", name: "SOC", agentIds: ["a"] }]);
    expect(parseBackendDepartmentViews({ views: [{ id: "../bad" }] })).toBeNull();
    if (!backend) throw new Error("Expected valid backend views");
    expect(mergeBackendDepartmentViews(preferences, backend)).toEqual(preferences);
    const enabled = setDepartmentBackendSync(preferences, true);
    const merged = mergeBackendDepartmentViews(enabled, backend);
    expect(merged.views).toHaveLength(2);
    const disabled = setDepartmentBackendSync({ ...merged, activeId: "backend:soc" }, false);
    expect(disabled.activeId).toBe(ALL_DEPARTMENTS);
    expect(disabled.views).toEqual(preferences.views);
  });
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

