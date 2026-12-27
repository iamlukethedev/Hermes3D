"use client";

import { useState } from "react";
import {
  ALL_DEPARTMENTS,
  isBackendView,
  setDepartmentBackendSync,
  type DepartmentPreferences,
  type DepartmentView,
} from "@/lib/office/departmentViews";

type AgentOption = { id: string; name: string };
type Update = (change: (previous: DepartmentPreferences) => DepartmentPreferences) => void;

function makeId() {
  return globalThis.crypto?.randomUUID?.() ??
    `department-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function EditView({
  view, views, agents, update,
}: {
  view: DepartmentView;
  views: DepartmentView[];
  agents: readonly AgentOption[];
  update: Update;
}) {
  const [name, setName] = useState(view.name);
  const [error, setError] = useState("");
  const missing = view.agentIds.filter((id) => !agents.some((agent) => agent.id === id));
  const changeView = (change: (current: DepartmentView) => DepartmentView) =>
    update((previous) => ({
      ...previous,
      views: previous.views.map((item) => item.id === view.id ? change(item) : item),
    }));

  return (
    <div className="mt-3 border-t border-amber-800/50 pt-3">
      <form onSubmit={(event) => {
        event.preventDefault();
        const trimmed = name.trim().slice(0, 80);
        if (!trimmed || views.some((item) =>
          item.id !== view.id && item.name.toLowerCase() === trimmed.toLowerCase()
        )) {
          setError("Enter a unique view name.");
          return;
        }
        setError("");
        changeView((current) => ({ ...current, name: trimmed }));
      }} className="flex gap-2">
        <input aria-label="View name" value={name} maxLength={80}
          onChange={(event) => setName(event.target.value)}
          className="min-w-0 flex-1 rounded bg-black/40 px-2 py-1" />
        <button type="submit" className="rounded border border-amber-700 px-2">Rename</button>
      </form>
      {error && <p role="alert" className="mt-1 text-red-300">{error}</p>}
      <fieldset className="mt-3">
        <legend className="text-amber-100">Agents in this view</legend>
        <div className="mt-1 max-h-48 overflow-y-auto">
          {agents.map((agent) => (
            <label key={agent.id} className="flex items-center gap-2 py-1">
              <input type="checkbox" checked={view.agentIds.includes(agent.id)}
                onChange={(event) => {
                  const checked = event.target.checked;
                  changeView((current) => ({
                    ...current,
                    agentIds: checked
                      ? [...new Set([...current.agentIds, agent.id])]
                      : current.agentIds.filter((id) => id !== agent.id),
                  }));
                }} />
              {agent.name}
            </label>
          ))}
        </div>
      </fieldset>
      {missing.length > 0 && (
        <p className="mt-2 text-amber-200">{missing.length} assigned agent(s) are currently unavailable.</p>
      )}
      <button type="button" className="mt-3 text-red-300 underline"
        onClick={() => update((previous) => ({
          ...previous,
          activeId: ALL_DEPARTMENTS,
          views: previous.views.filter((item) => item.id !== view.id),
        }))}>
        Delete view
      </button>
    </div>
  );
}

export function DepartmentViewPicker({
  preferences, agents, update,
}: {
  preferences: DepartmentPreferences;
  agents: readonly AgentOption[];
  update: Update;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const selected = preferences.views.find((view) => view.id === preferences.activeId);

  return (
    <aside aria-label="Department views"
      className="absolute left-1/2 top-3 z-30 w-64 -translate-x-1/2 rounded-lg border border-amber-800/60 bg-[#1a1008]/95 p-2 text-sm text-amber-50 shadow-lg">
      <div className="flex items-center gap-2">
        <select aria-label="Department view" value={preferences.activeId}
          className="min-w-0 flex-1 rounded bg-black/40 px-2 py-1"
          onChange={(event) => {
            const activeId = event.target.value;
            update((previous) => ({ ...previous, activeId }));
          }}>
          <option value={ALL_DEPARTMENTS}>All agents</option>
          {preferences.views.map((view) => <option key={view.id} value={view.id}>{view.name}</option>)}
        </select>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
          className="rounded border border-amber-700 px-2 py-1">
          Manage
        </button>
      </div>
      {open && (
        <div className="pt-2">
          <label className="mb-3 flex items-center gap-2">
            <input type="checkbox" checked={!!preferences.syncBackend}
              onChange={(event) => {
                const enabled = event.target.checked;
                update((previous) => setDepartmentBackendSync(previous, enabled));
              }} />
            Sync views from Hermes plugin
          </label>
          <form onSubmit={(event) => {
            event.preventDefault();
            const trimmed = name.trim().slice(0, 80);
            if (!trimmed || preferences.views.filter(view => !isBackendView(view.id)).length >= 50 ||
                preferences.views.some((view) => view.name.toLowerCase() === trimmed.toLowerCase())) {
              setError("Enter a unique name (up to 50 views).");
              return;
            }
            const id = makeId();
            update((previous) => ({
              ...previous,
              activeId: id,
              views: [...previous.views, { id, name: trimmed, agentIds: [] }],
            }));
            setName("");
            setError("");
          }} className="flex gap-2">
            <input aria-label="New department view name" placeholder="New view name" value={name}
              maxLength={80} onChange={(event) => setName(event.target.value)}
              className="min-w-0 flex-1 rounded bg-black/40 px-2 py-1" />
            <button type="submit" className="rounded border border-amber-700 px-2">Add</button>
          </form>
          {error && <p role="alert" className="mt-1 text-red-300">{error}</p>}
          {selected && !isBackendView(selected.id) && <EditView key={selected.id} view={selected}
            views={preferences.views} agents={agents} update={update} />}
          {selected && isBackendView(selected.id) && (
            <p className="mt-2 text-amber-200">Managed by the Hermes plugin.</p>
          )}
          {!selected && <p className="mt-2 text-amber-200">Add or select a view to assign agents.</p>}
        </div>
      )}
    </aside>
  );
}

