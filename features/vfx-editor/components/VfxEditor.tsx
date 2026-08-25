"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BattleVfxPlayer, preloadBattleVfxFrames } from "@/features/battle-vfx/components/BattleVfxPlayer";
import type {
  BattleVfxAnchor,
  BattleVfxCategory,
  BattleVfxDefinition,
  BattleVfxDefinitionOverride,
  BattleVfxDefinitionOverrideMap,
} from "@/features/battle-vfx/types";

type VfxUsageCount = {
  total: number;
  common: number;
  unique: number;
};

type VfxEditorPayload = {
  ok: boolean;
  error?: string;
  baseDefinitions?: BattleVfxDefinition[];
  effectiveDefinitions?: BattleVfxDefinition[];
  overrides?: BattleVfxDefinitionOverrideMap;
  usageCounts?: Record<string, VfxUsageCount>;
  revision?: string;
  categoryOptions?: BattleVfxCategory[];
  anchorOptions?: BattleVfxAnchor[];
};

const inputClass =
  "min-h-9 rounded border border-slate-300 bg-white px-2 text-sm text-slate-900 outline-none focus:border-sky-500";

const readApiPayload = async (response: Response): Promise<VfxEditorPayload> => {
  const text = await response.text();
  const payload = text.trim().length > 0 ? (JSON.parse(text) as VfxEditorPayload) : { ok: response.ok };
  if (!response.ok || payload.ok === false) {
    throw new Error(payload.error ?? `VFX editor API failed (${response.status}).`);
  }
  return payload;
};

const Field = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <label className="grid gap-1 text-xs font-semibold text-slate-600">
    <span>{label}</span>
    {children}
  </label>
);

const numberInput = (value: number | undefined) =>
  value === undefined || Number.isNaN(value) ? "" : String(value);

const parseNumberInput = (value: string) => {
  if (value.trim().length === 0) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const createDraftFromDefinition = (definition: BattleVfxDefinition): BattleVfxDefinitionOverride => ({
  fps: definition.fps,
  scale: definition.scale,
  offsetX: definition.offsetX ?? 0,
  offsetY: definition.offsetY ?? 0,
  defaultAnchor: definition.defaultAnchor,
  category: definition.category,
});

const applyDraft = (base: BattleVfxDefinition, draft: BattleVfxDefinitionOverride): BattleVfxDefinition => {
  const next = { ...base };
  if (draft.fps !== undefined) next.fps = draft.fps;
  if (draft.scale !== undefined) next.scale = draft.scale;
  if (draft.offsetX !== undefined) next.offsetX = draft.offsetX;
  if (draft.offsetY !== undefined) next.offsetY = draft.offsetY;
  if (draft.defaultAnchor !== undefined) next.defaultAnchor = draft.defaultAnchor;
  if (draft.category !== undefined) next.category = draft.category;
  return next;
};

const diffDraft = (base: BattleVfxDefinition, draft: BattleVfxDefinitionOverride): BattleVfxDefinitionOverride => {
  const diff: BattleVfxDefinitionOverride = {};
  if (draft.fps !== undefined && draft.fps !== base.fps) diff.fps = draft.fps;
  if (draft.scale !== undefined && draft.scale !== base.scale) diff.scale = draft.scale;
  if (draft.offsetX !== undefined && draft.offsetX !== (base.offsetX ?? 0)) diff.offsetX = draft.offsetX;
  if (draft.offsetY !== undefined && draft.offsetY !== (base.offsetY ?? 0)) diff.offsetY = draft.offsetY;
  if (draft.defaultAnchor !== undefined && draft.defaultAnchor !== base.defaultAnchor) diff.defaultAnchor = draft.defaultAnchor;
  if (draft.category !== undefined && draft.category !== base.category) diff.category = draft.category;
  return diff;
};

const previewAnchors: Record<BattleVfxAnchor, { x: number; y: number }> = {
  user: { x: 170, y: 170 },
  target: { x: 430, y: 110 },
  screen: { x: 300, y: 140 },
};

export const VfxEditor = () => {
  const [baseDefinitions, setBaseDefinitions] = useState<BattleVfxDefinition[]>([]);
  const [effectiveDefinitions, setEffectiveDefinitions] = useState<BattleVfxDefinition[]>([]);
  const [overrides, setOverrides] = useState<BattleVfxDefinitionOverrideMap>({});
  const [usageCounts, setUsageCounts] = useState<Record<string, VfxUsageCount>>({});
  const [categoryOptions, setCategoryOptions] = useState<BattleVfxCategory[]>([]);
  const [anchorOptions, setAnchorOptions] = useState<BattleVfxAnchor[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<BattleVfxCategory | "all">("all");
  const [draft, setDraft] = useState<BattleVfxDefinitionOverride>({});
  const [revision, setRevision] = useState("");
  const [status, setStatus] = useState("Loading VFX registry...");
  const [previewKey, setPreviewKey] = useState(0);

  const baseById = useMemo(() => new Map(baseDefinitions.map((definition) => [definition.id, definition])), [baseDefinitions]);
  const effectiveById = useMemo(
    () => new Map(effectiveDefinitions.map((definition) => [definition.id, definition])),
    [effectiveDefinitions],
  );
  const selectedBase = selectedId ? baseById.get(selectedId) : undefined;
  const selectedEffective = selectedBase ? applyDraft(selectedBase, draft) : undefined;
  const selectedSavedEffective = selectedId ? effectiveById.get(selectedId) : undefined;
  const selectedUsage = selectedId ? usageCounts[selectedId] ?? { total: 0, common: 0, unique: 0 } : { total: 0, common: 0, unique: 0 };
  const selectedDiff = selectedBase ? diffDraft(selectedBase, draft) : {};
  const hasUnsavedDiff = Object.keys(selectedDiff).length > 0 || (selectedId ? overrides[selectedId] !== undefined : false);

  const filteredDefinitions = useMemo(
    () =>
      effectiveDefinitions.filter((definition) => categoryFilter === "all" || definition.category === categoryFilter),
    [categoryFilter, effectiveDefinitions],
  );

  const load = async () => {
    setStatus("Loading VFX registry...");
    const payload = await readApiPayload(await fetch("/api/dev/vfx-editor", { cache: "no-store" }));
    const nextBase = payload.baseDefinitions ?? [];
    const nextEffective = payload.effectiveDefinitions ?? [];
    const nextOverrides = payload.overrides ?? {};
    setBaseDefinitions(nextBase);
    setEffectiveDefinitions(nextEffective);
    setOverrides(nextOverrides);
    setUsageCounts(payload.usageCounts ?? {});
    setRevision(payload.revision ?? "");
    setCategoryOptions(payload.categoryOptions ?? []);
    setAnchorOptions(payload.anchorOptions ?? []);
    const queryVfxId = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("vfxId") ?? "";
    const preferredVfxId = queryVfxId || selectedId;
    const nextSelectedId = preferredVfxId && nextBase.some((definition) => definition.id === preferredVfxId)
      ? preferredVfxId
      : nextBase[0]?.id ?? "";
    setSelectedId(nextSelectedId);
    const base = nextBase.find((definition) => definition.id === nextSelectedId);
    const effective = nextEffective.find((definition) => definition.id === nextSelectedId);
    if (base && effective) setDraft(createDraftFromDefinition(effective));
    setStatus("Loaded.");
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      load().catch((error) => setStatus(error instanceof Error ? error.message : "Failed to load."));
    }, 0);
    return () => window.clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    preloadBattleVfxFrames(selectedEffective);
  }, [selectedEffective]);

  const save = async () => {
    if (!selectedBase) return;
    setStatus("Saving...");
    const payload = await readApiPayload(await fetch("/api/dev/vfx-editor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vfxId: selectedBase.id,
        override: selectedDiff,
        expectedRevision: revision,
      }),
    }));
    setRevision(payload.revision ?? revision);
    setOverrides(payload.overrides ?? {});
    setEffectiveDefinitions(payload.effectiveDefinitions ?? effectiveDefinitions);
    setUsageCounts(payload.usageCounts ?? usageCounts);
    setStatus("Saved.");
  };

  const reset = async () => {
    if (!selectedBase) return;
    setStatus("Resetting...");
    const payload = await readApiPayload(await fetch("/api/dev/vfx-editor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vfxId: selectedBase.id,
        reset: true,
        expectedRevision: revision,
      }),
    }));
    setRevision(payload.revision ?? revision);
    setOverrides(payload.overrides ?? {});
    setEffectiveDefinitions(payload.effectiveDefinitions ?? effectiveDefinitions);
    setUsageCounts(payload.usageCounts ?? usageCounts);
    setDraft(createDraftFromDefinition(selectedBase));
    setStatus("Reset to base.");
  };

  const updateDraft = (next: Partial<BattleVfxDefinitionOverride>) => {
    setDraft((current) => ({ ...current, ...next }));
  };

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900">
      <div className="mx-auto grid max-w-7xl gap-4">
        <header className="grid gap-2">
          <h1 className="text-2xl font-bold">Battle VFX Editor</h1>
          <p className="text-sm text-slate-600">Generated registry is read-only. This editor saves only override diffs.</p>
          <div className="text-xs font-semibold text-slate-500">{status}</div>
        </header>

        <section className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <aside className="grid content-start gap-3 rounded border border-slate-200 bg-white p-4">
            <Field label="Category Filter">
              <select className={inputClass} value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as BattleVfxCategory | "all")}>
                <option value="all">all</option>
                {categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </Field>
            <div className="max-h-[70vh] overflow-auto rounded border border-slate-200">
              {filteredDefinitions.map((definition) => {
                const usage = usageCounts[definition.id] ?? { total: 0, common: 0, unique: 0 };
                const isSelected = definition.id === selectedId;
                const hasOverride = overrides[definition.id] !== undefined;
                return (
                  <button
                    className={`grid w-full gap-1 border-b border-slate-100 p-3 text-left text-xs hover:bg-slate-50 ${isSelected ? "bg-sky-50" : "bg-white"}`}
                    key={definition.id}
                    onClick={() => {
                      setSelectedId(definition.id);
                      setDraft(createDraftFromDefinition(definition));
                    }}
                    type="button"
                  >
                    <span className="font-bold text-slate-900">{definition.label}</span>
                    <span className="text-slate-500">{definition.category} / {definition.sourcePack}</span>
                    <span className="text-slate-500">Moves {usage.total} {hasOverride ? "/ Override" : ""}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {selectedBase && selectedEffective && selectedSavedEffective ? (
            <section className="grid gap-4">
              <div className="grid gap-4 rounded border border-slate-200 bg-white p-4 xl:grid-cols-[1fr_440px]">
                <div className="grid gap-3">
                  <div>
                    <h2 className="text-lg font-bold">{selectedBase.label}</h2>
                    <p className="break-all text-xs text-slate-500">{selectedBase.id}</p>
                    <p className="text-xs text-slate-500">source: {selectedBase.sourcePack} / frames: {selectedBase.frames.length}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded bg-slate-100 p-2"><strong>Usage</strong><br />{selectedUsage.total}</div>
                    <div className="rounded bg-slate-100 p-2"><strong>Common</strong><br />{selectedUsage.common}</div>
                    <div className="rounded bg-slate-100 p-2"><strong>Unique</strong><br />{selectedUsage.unique}</div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    <Field label="FPS">
                      <input className={inputClass} min="1" type="number" value={numberInput(draft.fps)} onChange={(event) => updateDraft({ fps: parseNumberInput(event.target.value) })} />
                    </Field>
                    <Field label="Scale">
                      <input className={inputClass} min="0.01" step="0.05" type="number" value={numberInput(draft.scale)} onChange={(event) => updateDraft({ scale: parseNumberInput(event.target.value) })} />
                    </Field>
                    <Field label="Category">
                      <select className={inputClass} value={draft.category ?? selectedBase.category} onChange={(event) => updateDraft({ category: event.target.value as BattleVfxCategory })}>
                        {categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
                      </select>
                    </Field>
                    <Field label="Offset X">
                      <input className={inputClass} step="1" type="number" value={numberInput(draft.offsetX)} onChange={(event) => updateDraft({ offsetX: parseNumberInput(event.target.value) })} />
                    </Field>
                    <Field label="Offset Y">
                      <input className={inputClass} step="1" type="number" value={numberInput(draft.offsetY)} onChange={(event) => updateDraft({ offsetY: parseNumberInput(event.target.value) })} />
                    </Field>
                    <Field label="Default Anchor">
                      <select className={inputClass} value={draft.defaultAnchor ?? selectedBase.defaultAnchor} onChange={(event) => updateDraft({ defaultAnchor: event.target.value as BattleVfxAnchor })}>
                        {anchorOptions.map((anchor) => <option key={anchor} value={anchor}>{anchor}</option>)}
                      </select>
                    </Field>
                  </div>
                  <div className="grid gap-1 rounded border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                    <div><strong>Base:</strong> fps {selectedBase.fps}, scale {selectedBase.scale}, offset {selectedBase.offsetX ?? 0}/{selectedBase.offsetY ?? 0}, {selectedBase.defaultAnchor}, {selectedBase.category}</div>
                    <div><strong>Saved Effective:</strong> fps {selectedSavedEffective.fps}, scale {selectedSavedEffective.scale}, offset {selectedSavedEffective.offsetX ?? 0}/{selectedSavedEffective.offsetY ?? 0}, {selectedSavedEffective.defaultAnchor}, {selectedSavedEffective.category}</div>
                    <div><strong>Unsaved Diff:</strong> {Object.keys(selectedDiff).length > 0 ? JSON.stringify(selectedDiff) : "none"}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button className="rounded bg-sky-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40" disabled={!hasUnsavedDiff} onClick={save} type="button">Save Override</button>
                    <button className="rounded bg-slate-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-40" disabled={overrides[selectedBase.id] === undefined && Object.keys(selectedDiff).length === 0} onClick={reset} type="button">Reset to Base</button>
                    <button className="rounded bg-emerald-600 px-4 py-2 text-sm font-bold text-white" onClick={() => setPreviewKey((value) => value + 1)} type="button">Preview</button>
                    <button className="rounded border border-slate-300 px-4 py-2 text-sm font-bold" onClick={() => load().catch((error) => setStatus(error instanceof Error ? error.message : "Reload failed."))} type="button">Reload</button>
                  </div>
                </div>

                <div className="grid gap-2">
                  <div className="relative h-[320px] overflow-hidden rounded bg-gradient-to-b from-slate-800 to-slate-950">
                    <div className="absolute left-[130px] top-[190px] h-14 w-20 rounded bg-amber-200 text-center text-xs font-bold leading-[3.5rem] text-slate-900">User</div>
                    <div className="absolute left-[390px] top-[120px] h-14 w-20 rounded bg-rose-200 text-center text-xs font-bold leading-[3.5rem] text-slate-900">Target</div>
                    <div className="absolute left-[270px] top-[160px] h-12 w-16 rounded border border-white/40 text-center text-xs font-bold leading-[3rem] text-white">Screen</div>
                    <BattleVfxPlayer
                      anchorPoint={previewAnchors[selectedEffective.defaultAnchor]}
                      definition={selectedEffective}
                      playKey={previewKey}
                    />
                  </div>
                  <p className="text-xs text-slate-500">Preview uses the current unsaved values and the selected default anchor.</p>
                </div>
              </div>
            </section>
          ) : (
            <section className="rounded border border-slate-200 bg-white p-6 text-sm text-slate-500">No VFX selected.</section>
          )}
        </section>
      </div>
    </main>
  );
};
