"use client";

import { useCallback, useEffect, useState } from "react";
import {
  departmentStorageKey,
  emptyDepartmentPreferences,
  parseDepartmentPreferences,
  type DepartmentPreferences,
} from "@/lib/office/departmentViews";

export function useDepartmentViews(gatewayUrl: string) {
  const key = departmentStorageKey(gatewayUrl);
  const [state, setState] = useState<{
    key: string;
    preferences: DepartmentPreferences;
  } | null>(null);

  useEffect(() => {
    let raw: string | null = null;
    try { raw = window.localStorage.getItem(key); } catch { /* storage unavailable */ }
    setState({ key, preferences: parseDepartmentPreferences(raw) });
  }, [key]);

  useEffect(() => {
    if (state?.key !== key) return;
    try { window.localStorage.setItem(key, JSON.stringify(state.preferences)); }
    catch { /* The selector still works for this session. */ }
  }, [key, state]);

  const update = useCallback((change: (previous: DepartmentPreferences) => DepartmentPreferences) => {
    setState((previous) => ({
      key,
      preferences: change(previous?.key === key
        ? previous.preferences : emptyDepartmentPreferences()),
    }));
  }, [key]);

  return {
    preferences: state?.key === key ? state.preferences : emptyDepartmentPreferences(),
    update,
  };
}
