import { describe, expect, it } from "vitest";

const { parseDepartmentFrame, mapDepartmentViews } = await import(
  "../../server/hermes-agent/office-departments"
);

describe("department bridge frames", () => {
  it("validates frames and maps only known profile IDs", () => {
    const frame = parseDepartmentFrame(JSON.stringify({
      v: 1, kind: "department.memberships",
      departments: [{ id: "soc", name: "SOC", profiles: ["a", "missing", "a"] }],
    }));
    expect(frame).not.toBeNull();
    expect(mapDepartmentViews(frame, [{ id: "a" }])).toEqual([
      { id: "soc", name: "SOC", agentIds: ["a"] },
    ]);
  });
  it("ignores unrelated or malformed events", () => {
    expect(parseDepartmentFrame("{")).toBeNull();
    expect(parseDepartmentFrame(JSON.stringify({ v: 1, kind: "agent.turn" }))).toBeNull();
  });
});
