"use client";

import { useSyncExternalStore } from "react";
import type { AiUsage } from "@/lib/ai";

export type UsageEntry = AiUsage & { at: number };

let entries: UsageEntry[] = [];
const listeners = new Set<() => void>();

export function recordUsage(usage: AiUsage[] | undefined) {
  if (!usage?.length) return;
  entries = [...usage.map((u) => ({ ...u, at: Date.now() })), ...entries].slice(0, 20);
  listeners.forEach((l) => l());
}

export function useUsage() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => entries,
    () => entries
  );
}

/**
 * Call one of your AI routes from the browser. Records usage for the dev panel.
 * Throws with a readable message on error.
 */
export async function callAi<T = Record<string, unknown>>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  recordUsage(data.usage);
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}
