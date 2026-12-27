/** Local presentation preferences. These views do not grant or restrict access. */
export type DepartmentView = {
  id: string;
  name: string;
  agentIds: string[];
};

export type DepartmentPreferences = {
  version: 1;
  activeId: string;
  views: DepartmentView[];
};

export const ALL_DEPARTMENTS = "all";

export const emptyDepartmentPreferences = (): DepartmentPreferences => ({
  version: 1,
  activeId: ALL_DEPARTMENTS,
  views: [],
});

export function parseDepartmentPreferences(raw: string | null): DepartmentPreferences {
  if (!raw) return emptyDepartmentPreferences();
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object") return emptyDepartmentPreferences();
    const input = data as Record<string, unknown>;
    if (input.version !== 1 || !Array.isArray(input.views)) {
      return emptyDepartmentPreferences();
    }
    const views: DepartmentView[] = [];
    const seen = new Set([ALL_DEPARTMENTS]);
    for (const item of input.views.slice(0, 50)) {
      if (!item || typeof item !== "object") continue;
      const { id, name, agentIds } = item as Record<string, unknown>;
      if (typeof id !== "string" || !id || seen.has(id) ||
          typeof name !== "string" || !name.trim() || !Array.isArray(agentIds)) continue;
      seen.add(id);
      views.push({
        id,
        name: name.trim().slice(0, 80),
        agentIds: [...new Set(agentIds.filter((v): v is string => typeof v === "string" && !!v))],
      });
    }
    return {
      version: 1,
      activeId: typeof input.activeId === "string" && seen.has(input.activeId)
        ? input.activeId : ALL_DEPARTMENTS,
      views,
    };
  } catch {
    return emptyDepartmentPreferences();
  }
}

export function filterDepartmentAgents<T extends { id: string }>(
  agents: readonly T[],
  preferences: DepartmentPreferences,
): T[] {
  const view = preferences.views.find((item) => item.id === preferences.activeId);
  if (!view) return [...agents];
  const ids = new Set(view.agentIds);
  return agents.filter((agent) => ids.has(agent.id));
}

/** Ignore URL credentials and query parameters when choosing a storage namespace. */
export function departmentStorageKey(gatewayUrl: string): string {
  let scope = "default";
  try {
    const url = new URL(gatewayUrl);
    scope = url.origin + url.pathname;
  } catch {
    // An unconfigured gateway shares the default local preferences.
  }
  return "hermes3d:department-views:v1:" + encodeURIComponent(scope);
}
