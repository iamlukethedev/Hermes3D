/** Validate optional department frames on the shared Hermes event bus. */
const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;

function parseDepartmentFrame(raw) {
  if (typeof raw !== "string" || raw.length > 100000) return null;
  let frame;
  try { frame = JSON.parse(raw); } catch { return null; }
  if (!frame || frame.v !== 1 || frame.kind !== "department.memberships" ||
      !Array.isArray(frame.departments) || frame.departments.length > 50) return null;
  const seen = new Set();
  const departments = [];
  for (const item of frame.departments) {
    if (!item || typeof item.id !== "string" || !ID.test(item.id) || seen.has(item.id) ||
        typeof item.name !== "string" || !item.name.trim() || !Array.isArray(item.profiles) ||
        item.profiles.length > 500 || item.profiles.some(p => typeof p !== "string" ||
          !p.trim() || p.trim().length > 128)) return null;
    seen.add(item.id);
    const profiles = [...new Set(item.profiles.slice(0, 500)
      .filter(p => typeof p === "string" && p.trim().length > 0 && p.trim().length <= 128)
      .map(p => p.trim()))];
    departments.push({ id: item.id, name: item.name.trim().slice(0, 80), profiles });
  }
  return { departments };
}

function mapDepartmentViews(frame, roster) {
  const ids = new Set(roster.map(agent => agent.id));
  return frame.departments.map(({ id, name, profiles }) => ({
    id, name, agentIds: profiles.filter(profile => ids.has(profile)),
  }));
}

module.exports = { parseDepartmentFrame, mapDepartmentViews };
