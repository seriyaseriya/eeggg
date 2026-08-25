"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type {
  RealtimeAutoUseCondition,
  RealtimeMoveDefinition,
  RealtimeMoveOverride,
} from "@/features/battle-realtime/logic/realtimeMoveOverrides";
import type { RealtimeTargetRule } from "@/features/battle-realtime/types";
import type { MoveEffect } from "@/features/battle/types";

type RealtimeMoveEditorRow = {
  category: "common" | "unique";
  baseMove: RealtimeMoveDefinition;
  override: RealtimeMoveOverride | null;
  effectiveMove: RealtimeMoveDefinition;
  hasOverride: boolean;
};

type RealtimeMoveEditorPayload = {
  ok: boolean;
  error?: string;
  summary?: {
    formalTotal: number;
    common: number;
    unique: number;
    unsupportedCount: number;
  };
  moves?: RealtimeMoveEditorRow[];
  move?: RealtimeMoveEditorRow;
  revision?: string;
};

const targetRules: RealtimeTargetRule[] = [
  "randomEnemy",
  "randomAlly",
  "lowestHpRatioEnemy",
  "lowestHpRatioAlly",
  "highestHpRatioEnemy",
  "self",
  "randomOtherAlly",
  "allEnemies",
  "allAllies",
  "randomKnockedOutAlly",
];

const autoUseConditions: RealtimeAutoUseCondition[] = [
  "hasDamagedHpTarget",
  "hasMissingSpTarget",
  "hasKnockedOutAlly",
  "hasDebuffTarget",
  "hasEnemyBuffTarget",
  "hasCopyableEnemyBuff",
];

const rankOptions = ["", "D", "C", "B", "A", "S"];
const inputClass =
  "min-h-9 rounded border border-slate-300 bg-white px-2 text-sm text-slate-900 outline-none focus:border-emerald-500";

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const readApiPayload = async (response: Response): Promise<RealtimeMoveEditorPayload> => {
  const text = await response.text();
  const payload = text.trim().length > 0 ? (JSON.parse(text) as RealtimeMoveEditorPayload) : { ok: response.ok };
  if (!response.ok || payload.ok === false) {
    throw new Error(payload.error ?? `Realtime move editor API failed (${response.status}).`);
  }
  return payload;
};

const numberOrUndefined = (value: string) => {
  if (value.trim().length === 0) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const pretty = (value: unknown) => JSON.stringify(value, null, 2);

const getRequestedMoveId = () => {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("moveId") ?? "";
};

const Field = ({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) => (
  <label className="grid gap-1 text-xs font-semibold text-slate-600">
    <span>{label}</span>
    {children}
  </label>
);

const createDraftFromRow = (row: RealtimeMoveEditorRow): RealtimeMoveOverride => ({
  spCost: row.effectiveMove.spCost,
  accuracy: row.effectiveMove.accuracy,
  rank: row.effectiveMove.rank,
  guaranteedHit: row.effectiveMove.guaranteedHit,
  oncePerBattle: row.effectiveMove.oncePerBattle,
  cooldownSeconds: row.effectiveMove.cooldownSeconds,
  realtimeTargetRule: row.effectiveMove.realtimeTargetRule,
  targetFilter: row.effectiveMove.targetFilter,
  realtimeAutoUseConditions: row.effectiveMove.realtimeAutoUseConditions,
  realtimeAfterMove: row.effectiveMove.realtimeAfterMove,
  effects: clone(row.effectiveMove.effects),
});

const booleanSelectValue = (value: boolean | undefined) => {
  if (value === undefined) return "";
  return value ? "true" : "false";
};

const parseBooleanSelectValue = (value: string) => {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
};

export const RealtimeMoveEditor = () => {
  const [rows, setRows] = useState<RealtimeMoveEditorRow[]>([]);
  const [summary, setSummary] = useState<RealtimeMoveEditorPayload["summary"]>();
  const [revision, setRevision] = useState("");
  const [selectedMoveId, setSelectedMoveId] = useState("");
  const [query, setQuery] = useState("");
  const [overrideOnly, setOverrideOnly] = useState(false);
  const [draft, setDraft] = useState<RealtimeMoveOverride>({});
  const [effectsJson, setEffectsJson] = useState("[]");
  const [targetFilterJson, setTargetFilterJson] = useState("{}");
  const [afterMoveJson, setAfterMoveJson] = useState("{}");
  const [status, setStatus] = useState("Loading...");
  const selectedMoveIdRef = useRef("");

  const selectedRow = rows.find((row) => row.baseMove.id === selectedMoveId) ?? rows[0];

  useEffect(() => {
    selectedMoveIdRef.current = selectedMoveId;
  }, [selectedMoveId]);

  const filteredRows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (overrideOnly && !row.hasOverride) return false;
      if (!normalizedQuery) return true;
      return `${row.effectiveMove.id} ${row.effectiveMove.name} ${row.effectiveMove.system} ${row.category}`
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [overrideOnly, query, rows]);

  const loadDraftFromRow = useCallback((row: RealtimeMoveEditorRow) => {
    setDraft(createDraftFromRow(row));
    setEffectsJson(pretty(row.effectiveMove.effects));
    setTargetFilterJson(pretty(row.effectiveMove.targetFilter ?? {}));
    setAfterMoveJson(pretty(row.effectiveMove.realtimeAfterMove ?? {}));
  }, []);

  const replaceRow = useCallback((row: RealtimeMoveEditorRow) => {
    setRows((current) => current.map((candidate) => candidate.baseMove.id === row.baseMove.id ? row : candidate));
    loadDraftFromRow(row);
  }, [loadDraftFromRow]);

  const applyLoadedPayload = useCallback((payload: RealtimeMoveEditorPayload) => {
    setRows(payload.moves ?? []);
    setSummary(payload.summary);
    setRevision(payload.revision ?? "");
    const requestedMoveId = getRequestedMoveId();
    const nextSelected = selectedMoveIdRef.current || requestedMoveId || payload.moves?.[0]?.baseMove.id || "";
    setSelectedMoveId(nextSelected);
    const row = payload.moves?.find((candidate) => candidate.baseMove.id === nextSelected) ?? payload.moves?.[0];
    if (row) loadDraftFromRow(row);
    setStatus("Loaded");
  }, [loadDraftFromRow]);

  const load = useCallback(async () => {
    setStatus("Loading...");
    const payload = await readApiPayload(await fetch("/api/dev/realtime-move-editor", { cache: "no-store" }));
    applyLoadedPayload(payload);
  }, [applyLoadedPayload]);

  useEffect(() => {
    let mounted = true;
    void fetch("/api/dev/realtime-move-editor", { cache: "no-store" })
      .then(readApiPayload)
      .then((payload) => {
        if (mounted) applyLoadedPayload(payload);
      })
      .catch((error: unknown) => {
        if (mounted) setStatus(error instanceof Error ? error.message : "Load failed.");
      });
    return () => {
      mounted = false;
    };
  }, [applyLoadedPayload]);

  const updateDraft = (update: (draft: RealtimeMoveOverride) => void) => {
    setDraft((current) => {
      const next = clone(current);
      update(next);
      return next;
    });
  };

  const buildOverride = (): RealtimeMoveOverride => {
    const next = clone(draft);
    next.effects = JSON.parse(effectsJson) as MoveEffect[];
    const targetFilter = JSON.parse(targetFilterJson) as RealtimeMoveOverride["targetFilter"];
    const afterMove = JSON.parse(afterMoveJson) as RealtimeMoveOverride["realtimeAfterMove"];
    next.targetFilter = targetFilter && Object.keys(targetFilter).length > 0 ? targetFilter : undefined;
    next.realtimeAfterMove = afterMove && Object.keys(afterMove).length > 0 ? afterMove : undefined;
    next.realtimeAutoUseConditions = next.realtimeAutoUseConditions?.filter(Boolean);
    return next;
  };

  const save = async () => {
    if (!selectedRow) return;
    setStatus("Saving...");
    const payload = await readApiPayload(await fetch("/api/dev/realtime-move-editor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moveId: selectedRow.baseMove.id,
        override: buildOverride(),
        expectedRevision: revision,
      }),
    }));
    if (!payload.move || !payload.revision) throw new Error("Realtime move editor API did not return saved move.");
    setRevision(payload.revision);
    replaceRow(payload.move);
    setStatus("Saved");
  };

  const reset = async () => {
    if (!selectedRow) return;
    setStatus("Resetting...");
    const payload = await readApiPayload(await fetch("/api/dev/realtime-move-editor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moveId: selectedRow.baseMove.id,
        reset: true,
        expectedRevision: revision,
      }),
    }));
    if (!payload.move || !payload.revision) throw new Error("Realtime move editor API did not return reset move.");
    setRevision(payload.revision);
    replaceRow(payload.move);
    setStatus("Reset to Generated Base");
  };

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-6 text-slate-100">
      <div className="mx-auto grid max-w-7xl gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Realtime Move Editor</h1>
            <p className="text-sm text-slate-400">
              {summary ? `${summary.common} common + ${summary.unique} unique / unsupported ${summary.unsupportedCount}` : "Realtime generated base"}
              {" / "}revision {revision.slice(0, 8)}
            </p>
          </div>
          <div className="flex gap-2">
            <Link className="rounded border border-slate-600 px-3 py-2 text-sm" href="/dev/realtime-battle-lab">Battle Lab</Link>
            <Link className="rounded border border-slate-600 px-3 py-2 text-sm" href="/dev/move-editor">Turn Move Editor</Link>
            <Link className="rounded border border-slate-600 px-3 py-2 text-sm" href="/dev/vfx-editor">VFX Editor</Link>
            <button className="rounded bg-slate-700 px-3 py-2 text-sm" onClick={() => void load()}>Reload</button>
          </div>
        </header>

        <section className="grid gap-4 lg:grid-cols-[360px_1fr]">
          <aside className="rounded border border-slate-800 bg-slate-900 p-3">
            <div className="grid gap-2">
              <input className={inputClass} placeholder="Search move id / name / system" value={query} onChange={(event) => setQuery(event.target.value)} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={overrideOnly} onChange={(event) => setOverrideOnly(event.target.checked)} />
                Override only
              </label>
              <div className="max-h-[70vh] overflow-auto rounded border border-slate-800">
                {filteredRows.map((row) => (
                  <button
                    className={`grid w-full gap-1 border-b border-slate-800 px-3 py-2 text-left text-sm ${row.baseMove.id === selectedRow?.baseMove.id ? "bg-emerald-950" : "bg-slate-900 hover:bg-slate-800"}`}
                    key={row.baseMove.id}
                    onClick={() => {
                      setSelectedMoveId(row.baseMove.id);
                      loadDraftFromRow(row);
                    }}
                  >
                    <span className="font-semibold">{row.effectiveMove.name}</span>
                    <span className="text-xs text-slate-400">{row.baseMove.id}</span>
                    <span className="text-xs text-slate-500">{row.category} / {row.effectiveMove.system} / {row.effectiveMove.rank ?? "no-rank"} {row.hasOverride ? " / Override" : ""}</span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {selectedRow ? (
            <section className="grid gap-4">
              <div className="rounded border border-slate-800 bg-slate-900 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">{selectedRow.effectiveMove.name}</h2>
                    <p className="text-xs text-slate-400">{selectedRow.baseMove.id} / {selectedRow.category} / {selectedRow.effectiveMove.system}</p>
                  </div>
                  {selectedRow.hasOverride ? <span className="rounded bg-amber-500 px-2 py-1 text-xs font-bold text-slate-950">Override</span> : <span className="rounded bg-slate-700 px-2 py-1 text-xs">Generated Base</span>}
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-4">
                  <Field label="SP Cost"><input className={inputClass} type="number" min="0" value={draft.spCost ?? ""} onChange={(event) => updateDraft((next) => { next.spCost = Number(event.target.value); })} /></Field>
                  <Field label="Accuracy"><input className={inputClass} type="number" min="0" max="100" value={draft.accuracy ?? ""} onChange={(event) => updateDraft((next) => { next.accuracy = Number(event.target.value); })} /></Field>
                  <Field label="Rank">
                    <select className={inputClass} value={draft.rank ?? ""} onChange={(event) => updateDraft((next) => { next.rank = event.target.value ? event.target.value as RealtimeMoveDefinition["rank"] : undefined; })}>
                      {rankOptions.map((rank) => <option key={rank} value={rank}>{rank || "none"}</option>)}
                    </select>
                  </Field>
                  <Field label="Cooldown Seconds"><input className={inputClass} type="number" min="0" step="0.1" value={draft.cooldownSeconds ?? ""} onChange={(event) => updateDraft((next) => { next.cooldownSeconds = numberOrUndefined(event.target.value); })} /></Field>
                  <Field label="Guaranteed Hit">
                    <select className={inputClass} value={booleanSelectValue(draft.guaranteedHit)} onChange={(event) => updateDraft((next) => { next.guaranteedHit = parseBooleanSelectValue(event.target.value); })}>
                      <option value="">base/default</option>
                      <option value="true">true</option>
                      <option value="false">false</option>
                    </select>
                  </Field>
                  <Field label="Once Per Battle">
                    <select className={inputClass} value={booleanSelectValue(draft.oncePerBattle)} onChange={(event) => updateDraft((next) => { next.oncePerBattle = parseBooleanSelectValue(event.target.value); })}>
                      <option value="">base/default</option>
                      <option value="true">true</option>
                      <option value="false">false</option>
                    </select>
                  </Field>
                  <Field label="Target Rule">
                    <select className={inputClass} value={draft.realtimeTargetRule ?? ""} onChange={(event) => updateDraft((next) => { next.realtimeTargetRule = event.target.value as RealtimeTargetRule; })}>
                      {targetRules.map((rule) => <option key={rule} value={rule}>{rule}</option>)}
                    </select>
                  </Field>
                  <Field label="Auto-use Conditions">
                    <select
                      className={inputClass}
                      multiple
                      value={draft.realtimeAutoUseConditions ?? []}
                      onChange={(event) => updateDraft((next) => {
                        next.realtimeAutoUseConditions = Array.from(event.target.selectedOptions).map((option) => option.value as RealtimeAutoUseCondition);
                      })}
                    >
                      {autoUseConditions.map((condition) => <option key={condition} value={condition}>{condition}</option>)}
                    </select>
                  </Field>
                </div>

                <div className="mt-4 grid gap-3 lg:grid-cols-3">
                  <Field label="Target Filter JSON">
                    <textarea className={`${inputClass} min-h-32 font-mono`} value={targetFilterJson} onChange={(event) => setTargetFilterJson(event.target.value)} />
                  </Field>
                  <Field label="After Move JSON">
                    <textarea className={`${inputClass} min-h-32 font-mono`} value={afterMoveJson} onChange={(event) => setAfterMoveJson(event.target.value)} />
                  </Field>
                  <Field label="Effects JSON">
                    <textarea className={`${inputClass} min-h-32 font-mono`} value={effectsJson} onChange={(event) => setEffectsJson(event.target.value)} />
                  </Field>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button className="rounded bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950" onClick={() => void save()}>Save Override</button>
                  <button className="rounded bg-slate-700 px-4 py-2 text-sm" onClick={() => void reset()}>Reset to Generated Base</button>
                  <span className="text-sm text-slate-400">{status}</span>
                </div>
              </div>

              <section className="grid gap-3 lg:grid-cols-3">
                <div className="rounded border border-slate-800 bg-slate-900 p-3">
                  <h3 className="mb-2 font-semibold">Generated Base</h3>
                  <pre className="max-h-96 overflow-auto whitespace-pre-wrap text-xs text-slate-300">{pretty(selectedRow.baseMove)}</pre>
                </div>
                <div className="rounded border border-slate-800 bg-slate-900 p-3">
                  <h3 className="mb-2 font-semibold">Override</h3>
                  <pre className="max-h-96 overflow-auto whitespace-pre-wrap text-xs text-amber-200">{pretty(selectedRow.override ?? {})}</pre>
                </div>
                <div className="rounded border border-slate-800 bg-slate-900 p-3">
                  <h3 className="mb-2 font-semibold">Effective</h3>
                  <pre className="max-h-96 overflow-auto whitespace-pre-wrap text-xs text-emerald-200">{pretty(selectedRow.effectiveMove)}</pre>
                </div>
              </section>
            </section>
          ) : (
            <section className="rounded border border-slate-800 bg-slate-900 p-4">No realtime move selected.</section>
          )}
        </section>
      </div>
    </main>
  );
};
