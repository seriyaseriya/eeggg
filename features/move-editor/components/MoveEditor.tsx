"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  resolveEffectiveMoveDefinition,
  type MoveBalanceOverride,
} from "@/features/battle/logic/moveBalanceOverrides";
import { BattleVfxPlayer, preloadBattleVfxFrames } from "@/features/battle-vfx/components/BattleVfxPlayer";
import { battleVfxDefinitions, getBattleVfxDefinition } from "@/features/battle-vfx/data/battleVfxDefinitions";
import { getMoveVisualEffectBindings } from "@/features/battle-vfx/logic/moveVisualEffects";
import type { MoveDefinition, MoveEffect, MoveVisualEffectBinding } from "@/features/battle/types";

type MoveEditorRow = {
  category: "common" | "unique";
  baseMove: MoveDefinition;
  override: MoveBalanceOverride | null;
  effectiveMove: MoveDefinition;
  hasOverride: boolean;
};

type MoveEditorPayload = {
  ok: boolean;
  error?: string;
  moves?: MoveEditorRow[];
  revision?: string;
  move?: MoveEditorRow;
};

const systems = ["all", "meat", "seafood", "bread", "rice", "noodle", "vegetable", "dairy", "egg", "sweet"] as const;
const ranks = ["all", "D", "C", "B", "A", "S"] as const;
const vfxFilters = ["all", "with-vfx", "without-vfx", "override"] as const;
const targets = ["", "selectedEnemy", "singleEnemy", "allEnemies", "selectedAlly", "singleAlly", "allAllies", "self"] as const;
const triggers = ["", "onMove", "beforeMove", "beforeDamage", "afterDamage", "afterMove"] as const;
const attributes = ["", "heat", "cold", "grass", "none"] as const;
const vfxCategories = ["all", "hit", "slash", "explosion", "fire", "water", "wind", "earth", "heal", "buff", "debuff", "barrier", "magic", "other"] as const;
const vfxTriggers = ["moveUsed", "hit", "heal", "buff", "debuff", "barrier", "revive"] as const;
const vfxAnchors = ["", "target", "user", "screen"] as const;

const readApiPayload = async (response: Response): Promise<MoveEditorPayload> => {
  const text = await response.text();
  const payload = text.trim().length > 0 ? (JSON.parse(text) as MoveEditorPayload) : { ok: response.ok };
  if (!response.ok || payload.ok === false) {
    throw new Error(payload.error ?? `Move editor API failed (${response.status}).`);
  }
  return payload;
};

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const isEmptyOverride = (override: MoveBalanceOverride) => Object.keys(override).length === 0;

const firstDamageMultiplier = (move: MoveDefinition) => {
  const effect = move.effects.find((candidate) => candidate.type === "damage");
  return effect?.type === "damage" ? effect.multiplier : move.role === "attack" ? move.damageMultiplier : undefined;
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

const inputClass =
  "min-h-9 rounded border border-slate-300 bg-white px-2 text-sm text-slate-900 outline-none focus:border-sky-500";

const numberOrUndefined = (value: string) => {
  if (value.trim().length === 0) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const percentToRatio = (value: string) => {
  const parsed = numberOrUndefined(value);
  return parsed === undefined ? undefined : parsed / 100;
};

const ratioToPercent = (value: unknown) => (typeof value === "number" ? String(Math.round(value * 10000) / 100) : "");

const setObjectField = (object: Record<string, unknown>, key: string, value: unknown) => {
  if (value === undefined || value === "") delete object[key];
  else object[key] = value;
};

const effectHeader = (effect: MoveEffect) => {
  if (effect.type === "damage") return `damage x${effect.multiplier}`;
  if (effect.type === "healHp") return `healHp ${effect.heal.valueType}`;
  if (effect.type === "healSp") return `healSp ${effect.valueType}`;
  if (effect.type === "statStage") return `statStage ${effect.stat} ${effect.stages > 0 ? "+" : ""}${effect.stages}`;
  return effect.type;
};

const EffectEditor = ({
  effect,
  index,
  onChange,
}: {
  effect: MoveEffect;
  index: number;
  onChange: (nextEffect: MoveEffect) => void;
}) => {
  const update = (mutator: (draft: Record<string, unknown>) => void) => {
    const draft = clone(effect) as unknown as Record<string, unknown>;
    mutator(draft);
    onChange(draft as unknown as MoveEffect);
  };

  const commonControls = (
    <div className="grid grid-cols-3 gap-2">
      <Field label="Target">
        <select
          className={inputClass}
          value={effect.target ?? ""}
          onChange={(event) => update((draft) => setObjectField(draft, "target", event.target.value || undefined))}
        >
          {targets.map((target) => <option key={target} value={target}>{target || "move default"}</option>)}
        </select>
      </Field>
      <Field label="Chance %">
        <input
          className={inputClass}
          type="number"
          min="0"
          max="100"
          value={ratioToPercent(effect.chance)}
          onChange={(event) => update((draft) => setObjectField(draft, "chance", percentToRatio(event.target.value)))}
        />
      </Field>
      <Field label="Trigger">
        <select
          className={inputClass}
          value={effect.trigger ?? ""}
          onChange={(event) => update((draft) => setObjectField(draft, "trigger", event.target.value || undefined))}
        >
          {triggers.map((trigger) => <option key={trigger} value={trigger}>{trigger || "onMove/default"}</option>)}
        </select>
      </Field>
    </div>
  );

  const renderSpecificControls = () => {
    switch (effect.type) {
      case "damage":
        return (
          <div className="grid grid-cols-4 gap-2">
            <Field label="Multiplier">
              <input className={inputClass} type="number" step="0.1" value={effect.multiplier} onChange={(event) => update((draft) => { draft.multiplier = Number(event.target.value); })} />
            </Field>
            <Field label="Defense Ignore %">
              <input className={inputClass} type="number" min="0" max="100" value={ratioToPercent(effect.defenseIgnoreRatio)} onChange={(event) => update((draft) => setObjectField(draft, "defenseIgnoreRatio", percentToRatio(event.target.value)))} />
            </Field>
            <Field label="Ignore +Defense Stages">
              <input className={inputClass} type="number" min="1" value={effect.ignorePositiveDefenseStages ?? ""} onChange={(event) => update((draft) => setObjectField(draft, "ignorePositiveDefenseStages", numberOrUndefined(event.target.value)))} />
            </Field>
            <Field label="Ignore All +Defense">
              <input type="checkbox" checked={effect.ignoreAllPositiveDefenseStages === true} onChange={(event) => update((draft) => setObjectField(draft, "ignoreAllPositiveDefenseStages", event.target.checked || undefined))} />
            </Field>
          </div>
        );
      case "healHp":
        return (
          <div className="grid grid-cols-2 gap-2">
            <Field label="Heal Type">
              <select className={inputClass} value={effect.heal.valueType} onChange={(event) => update((draft) => { draft.heal = { ...(draft.heal as object), valueType: event.target.value }; })}>
                {["flat", "maxHpRatio", "attackRatio"].map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </Field>
            <Field label="Amount">
              <input className={inputClass} type="number" step="0.01" value={effect.heal.amount} onChange={(event) => update((draft) => { draft.heal = { ...(draft.heal as object), amount: Number(event.target.value) }; })} />
            </Field>
          </div>
        );
      case "healSp":
        return (
          <div className="grid grid-cols-2 gap-2">
            <Field label="SP Type">
              <select className={inputClass} value={effect.valueType} onChange={(event) => update((draft) => { draft.valueType = event.target.value; })}>
                {["flat", "maxSpRatio"].map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </Field>
            <Field label="Amount">
              <input className={inputClass} type="number" step="0.01" value={effect.amount} onChange={(event) => update((draft) => { draft.amount = Number(event.target.value); })} />
            </Field>
          </div>
        );
      case "statStage":
        return (
          <div className="grid grid-cols-4 gap-2">
            <Field label="Stat">
              <select className={inputClass} value={effect.stat} onChange={(event) => update((draft) => { draft.stat = event.target.value; })}>
                <option value="attack">attack</option>
                <option value="defense">defense</option>
              </select>
            </Field>
            <Field label="Stages">
              <select className={inputClass} value={effect.stages} onChange={(event) => update((draft) => { draft.stages = Number(event.target.value); })}>
                {[-2, -1, 1, 2].map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </Field>
            <Field label="Mode">
              <select className={inputClass} value={effect.mode ?? "add"} onChange={(event) => update((draft) => setObjectField(draft, "mode", event.target.value === "add" ? undefined : event.target.value))}>
                <option value="add">add</option>
                <option value="setToMax">setToMax</option>
              </select>
            </Field>
            <Field label="Duration">
              <input className={inputClass} type="number" min="1" value={effect.durationTurns} onChange={(event) => update((draft) => { draft.durationTurns = Number(event.target.value); })} />
            </Field>
          </div>
        );
      case "evasionModifier":
      case "normalAttackEvasion":
        return (
          <div className="grid grid-cols-2 gap-2">
            <Field label="Evasion %">
              <input className={inputClass} type="number" min="0" max="100" value={ratioToPercent(effect.evasionChance)} onChange={(event) => update((draft) => { draft.evasionChance = percentToRatio(event.target.value) ?? 0; })} />
            </Field>
            <Field label="Duration">
              <input className={inputClass} type="number" min="1" value={effect.durationTurns} onChange={(event) => update((draft) => { draft.durationTurns = Number(event.target.value); })} />
            </Field>
          </div>
        );
      case "barrier":
      case "drain":
      case "revive":
        return (
          <Field label={`${effect.type === "barrier" ? "HP" : effect.type === "drain" ? "Damage" : "Revive HP"} Ratio %`}>
            <input className={inputClass} type="number" min="0" max="100" value={ratioToPercent("hpRatio" in effect ? effect.hpRatio : effect.ratio)} onChange={(event) => update((draft) => { draft["hpRatio" in effect ? "hpRatio" : "ratio"] = percentToRatio(event.target.value) ?? 0; })} />
          </Field>
        );
      case "damageReduction":
        return (
          <div className="grid grid-cols-3 gap-2">
            <Field label="Reduction %">
              <input className={inputClass} type="number" min="0" max="100" value={ratioToPercent(effect.ratio)} onChange={(event) => update((draft) => { draft.ratio = percentToRatio(event.target.value) ?? 0; })} />
            </Field>
            <Field label="Duration">
              <input className={inputClass} type="number" min="1" value={effect.durationTurns ?? ""} onChange={(event) => update((draft) => setObjectField(draft, "durationTurns", numberOrUndefined(event.target.value)))} />
            </Field>
            <Field label="Hit Count">
              <input className={inputClass} type="number" min="1" value={effect.hitCount ?? ""} onChange={(event) => update((draft) => setObjectField(draft, "hitCount", numberOrUndefined(event.target.value)))} />
            </Field>
          </div>
        );
      case "recoil":
        return (
          <div className="grid grid-cols-2 gap-2">
            <Field label="Recoil Type">
              <select className={inputClass} value={effect.valueType} onChange={(event) => update((draft) => { draft.valueType = event.target.value; })}>
                <option value="maxHpRatio">maxHpRatio</option>
                <option value="damageRatio">damageRatio</option>
              </select>
            </Field>
            <Field label="Ratio %">
              <input className={inputClass} type="number" min="0" max="100" value={ratioToPercent(effect.ratio)} onChange={(event) => update((draft) => { draft.ratio = percentToRatio(event.target.value) ?? 0; })} />
            </Field>
          </div>
        );
      case "cleanse":
      case "removeBuff":
        return (
          <Field label="Mode">
            <select className={inputClass} value={effect.mode} onChange={(event) => update((draft) => { draft.mode = event.target.value; })}>
              <option value="one">one</option>
              <option value="all">all</option>
            </select>
          </Field>
        );
      case "regeneration":
        return (
          <div className="grid grid-cols-2 gap-2">
            <Field label="HP Ratio %">
              <input className={inputClass} type="number" min="0" max="100" value={ratioToPercent(effect.hpRatio)} onChange={(event) => update((draft) => { draft.hpRatio = percentToRatio(event.target.value) ?? 0; })} />
            </Field>
            <Field label="Duration">
              <input className={inputClass} type="number" min="1" value={effect.durationTurns} onChange={(event) => update((draft) => { draft.durationTurns = Number(event.target.value); })} />
            </Field>
          </div>
        );
      case "nextAttackBoost":
        return (
          <div className="grid grid-cols-3 gap-2">
            <Field label="Multiplier">
              <input className={inputClass} type="number" step="0.1" value={effect.multiplier} onChange={(event) => update((draft) => { draft.multiplier = Number(event.target.value); })} />
            </Field>
            <Field label="Duration">
              <input className={inputClass} type="number" min="1" value={effect.durationTurns ?? ""} onChange={(event) => update((draft) => setObjectField(draft, "durationTurns", numberOrUndefined(event.target.value)))} />
            </Field>
            <Field label="Until Used">
              <input type="checkbox" checked={effect.untilUsed === true} onChange={(event) => update((draft) => setObjectField(draft, "untilUsed", event.target.checked ? true : undefined))} />
            </Field>
          </div>
        );
      case "nextAccuracyBoost":
        return (
          <div className="grid grid-cols-3 gap-2">
            <Field label="Accuracy">
              <input className={inputClass} type="number" value={effect.accuracy} onChange={(event) => update((draft) => { draft.accuracy = Number(event.target.value); })} />
            </Field>
            <Field label="Duration">
              <input className={inputClass} type="number" min="1" value={effect.durationTurns ?? ""} onChange={(event) => update((draft) => setObjectField(draft, "durationTurns", numberOrUndefined(event.target.value)))} />
            </Field>
            <Field label="Until Used">
              <input type="checkbox" checked={effect.untilUsed === true} onChange={(event) => update((draft) => setObjectField(draft, "untilUsed", event.target.checked ? true : undefined))} />
            </Field>
          </div>
        );
      case "accuracyModifier":
        return (
          <div className="grid grid-cols-2 gap-2">
            <Field label="Accuracy Delta">
              <input className={inputClass} type="number" value={effect.accuracyDelta} onChange={(event) => update((draft) => { draft.accuracyDelta = Number(event.target.value); })} />
            </Field>
            <Field label="Duration">
              <input className={inputClass} type="number" min="1" value={effect.durationTurns} onChange={(event) => update((draft) => { draft.durationTurns = Number(event.target.value); })} />
            </Field>
          </div>
        );
      case "copyBuffs":
        return (
          <div className="flex gap-4 text-sm">
            {["attack", "defense"].map((stat) => (
              <label key={stat} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={effect.stats.includes(stat as "attack" | "defense")}
                  onChange={(event) => update((draft) => {
                    const current = new Set(effect.stats);
                    if (event.target.checked) current.add(stat as "attack" | "defense");
                    else current.delete(stat as "attack" | "defense");
                    draft.stats = [...current];
                  })}
                />
                {stat}
              </label>
            ))}
          </div>
        );
      case "changeAttribute":
        return (
          <div className="grid grid-cols-3 gap-2">
            <Field label="Attribute">
              <select className={inputClass} value={effect.attribute ?? ""} onChange={(event) => update((draft) => setObjectField(draft, "attribute", event.target.value || undefined))}>
                {attributes.map((attribute) => <option key={attribute} value={attribute}>{attribute || "runtime choice"}</option>)}
              </select>
            </Field>
            <Field label="Selection">
              <select className={inputClass} value={effect.selection ?? ""} onChange={(event) => update((draft) => setObjectField(draft, "selection", event.target.value || undefined))}>
                <option value="">fixed</option>
                <option value="runtimeChoice">runtimeChoice</option>
              </select>
            </Field>
            <Field label="Duration">
              <input className={inputClass} type="number" min="1" value={effect.durationTurns} onChange={(event) => update((draft) => { draft.durationTurns = Number(event.target.value); })} />
            </Field>
          </div>
        );
      case "repeatMove":
        return (
          <div className="grid grid-cols-2 gap-2">
            <Field label="Repeat Count">
              <input className={inputClass} type="number" min="1" value={effect.repeatCount} onChange={(event) => update((draft) => { draft.repeatCount = Number(event.target.value); })} />
            </Field>
            <Field label="Consume SP">
              <input type="checkbox" checked={effect.consumeSp !== false} onChange={(event) => update((draft) => setObjectField(draft, "consumeSp", event.target.checked ? undefined : false))} />
            </Field>
          </div>
        );
      case "multiHit":
        return (
          <div className="grid grid-cols-3 gap-2">
            <Field label="Min Hits">
              <input className={inputClass} type="number" min="1" value={effect.minHits} onChange={(event) => update((draft) => { draft.minHits = Number(event.target.value); })} />
            </Field>
            <Field label="Max Hits">
              <input className={inputClass} type="number" min="1" value={effect.maxHits ?? ""} onChange={(event) => update((draft) => setObjectField(draft, "maxHits", numberOrUndefined(event.target.value)))} />
            </Field>
            <Field label="Damage Multiplier">
              <input className={inputClass} type="number" step="0.1" value={effect.damage.multiplier} onChange={(event) => update((draft) => { draft.damage = { ...(draft.damage as object), multiplier: Number(event.target.value) }; })} />
            </Field>
          </div>
        );
      default:
        return (
          <pre className="max-h-48 overflow-auto rounded bg-slate-950 p-3 text-xs text-slate-100">
            {JSON.stringify(effect, null, 2)}
          </pre>
        );
    }
  };

  return (
    <section className="grid gap-3 rounded border border-slate-200 bg-white p-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-bold text-slate-800">#{index + 1} {effectHeader(effect)}</h4>
        <span className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-500">{effect.type}</span>
      </div>
      {commonControls}
      {renderSpecificControls()}
    </section>
  );
};

export const MoveEditor = () => {
  const [moves, setMoves] = useState<MoveEditorRow[]>([]);
  const [revision, setRevision] = useState("");
  const [selectedMoveId, setSelectedMoveId] = useState("");
  const [draftOverride, setDraftOverride] = useState<MoveBalanceOverride>({});
  const [dirty, setDirty] = useState(false);
  const [query, setQuery] = useState("");
  const [systemFilter, setSystemFilter] = useState<(typeof systems)[number]>("all");
  const [rankFilter, setRankFilter] = useState<(typeof ranks)[number]>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | "common" | "unique">("all");
  const [vfxFilter, setVfxFilter] = useState<(typeof vfxFilters)[number]>("all");
  const [status, setStatus] = useState("Loading...");
  const [isSaving, setIsSaving] = useState(false);
  const [previewVfxKey, setPreviewVfxKey] = useState(0);
  const [previewVfxIndex, setPreviewVfxIndex] = useState(0);
  const [vfxCategoryFilter, setVfxCategoryFilter] = useState<(typeof vfxCategories)[number]>("all");

  const load = async () => {
    setStatus("Loading...");
    const payload = await readApiPayload(await fetch("/api/dev/move-editor", { cache: "no-store" }));
    const nextMoves = payload.moves ?? [];
    setMoves(nextMoves);
    setRevision(payload.revision ?? "");
    const queryMoveId = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("moveId") ?? "";
    const preferredMoveId = queryMoveId || selectedMoveId;
    const nextSelectedId = preferredMoveId && nextMoves.some((row) => row.baseMove.id === preferredMoveId)
      ? preferredMoveId
      : nextMoves[0]?.baseMove.id ?? "";
    setSelectedMoveId(nextSelectedId);
    const selected = nextMoves.find((row) => row.baseMove.id === nextSelectedId);
    setDraftOverride(clone(selected?.override ?? {}));
    setDirty(false);
    setStatus("Loaded.");
  };

  useEffect(() => {
    queueMicrotask(() => {
      load().catch((error: unknown) => setStatus(error instanceof Error ? error.message : "Failed to load."));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedRow = moves.find((row) => row.baseMove.id === selectedMoveId);
  const effectiveMove = selectedRow ? resolveEffectiveMoveDefinition(selectedRow.baseMove, draftOverride) : undefined;
  const baseVisualEffectBindings = getMoveVisualEffectBindings(selectedRow?.baseMove);
  const visualEffectBindings = getMoveVisualEffectBindings(effectiveMove);
  const hasVfxOverride =
    selectedRow?.override?.visualEffectId !== undefined || selectedRow?.override?.visualEffects !== undefined;
  const previewVfxBinding = visualEffectBindings[previewVfxIndex] ?? visualEffectBindings[0];
  const selectedVfxDefinition = getBattleVfxDefinition(previewVfxBinding?.visualEffectId);
  const filteredVfxDefinitions = battleVfxDefinitions.filter(
    (definition) => vfxCategoryFilter === "all" || definition.category === vfxCategoryFilter,
  );

  const filteredMoves = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return moves.filter(({ baseMove, effectiveMove: currentEffective, category }) => {
      if (categoryFilter !== "all" && category !== categoryFilter) return false;
      if (systemFilter !== "all" && baseMove.system !== systemFilter) return false;
      if (rankFilter !== "all" && currentEffective.rank !== rankFilter) return false;
      const currentVfxBindings = getMoveVisualEffectBindings(currentEffective);
      const rowHasVfxOverride = currentEffective.visualEffectId !== baseMove.visualEffectId ||
        JSON.stringify(currentEffective.visualEffects ?? null) !== JSON.stringify(baseMove.visualEffects ?? null);
      if (vfxFilter === "with-vfx" && currentVfxBindings.length < 1) return false;
      if (vfxFilter === "without-vfx" && currentVfxBindings.length > 0) return false;
      if (vfxFilter === "override" && !rowHasVfxOverride) return false;
      if (normalizedQuery.length === 0) return true;
      return baseMove.id.toLowerCase().includes(normalizedQuery) || baseMove.name.toLowerCase().includes(normalizedQuery);
    });
  }, [categoryFilter, moves, query, rankFilter, systemFilter, vfxFilter]);

  const selectMove = (moveId: string) => {
    if (dirty && !window.confirm("Unsaved changes will be discarded. Continue?")) return;
    const row = moves.find((candidate) => candidate.baseMove.id === moveId);
    setSelectedMoveId(moveId);
    setDraftOverride(clone(row?.override ?? {}));
    setDirty(false);
  };

  const setOverrideField = <Key extends keyof MoveBalanceOverride>(key: Key, value: MoveBalanceOverride[Key] | undefined) => {
    setDraftOverride((current) => {
      const next = { ...current };
      if (value === undefined || value === false || value === "") delete next[key];
      else next[key] = value as MoveBalanceOverride[Key];
      return next;
    });
    setDirty(true);
  };

const updateEffect = (index: number, nextEffect: MoveEffect) => {
    if (!effectiveMove) return;
    const nextEffects = clone(effectiveMove.effects);
    nextEffects[index] = nextEffect;
    setOverrideField("effects", nextEffects);
  };

  type VisualEffectBindingPatch = Partial<Omit<MoveVisualEffectBinding, "anchor">> & {
    anchor?: MoveVisualEffectBinding["anchor"] | "";
  };

  const setVisualEffectBindings = (nextBindings: MoveVisualEffectBinding[]) => {
    setDraftOverride((current) => {
      const next = { ...current };
      delete next.visualEffectId;
      next.visualEffects = nextBindings;
      return next;
    });
    setDirty(true);
  };

  const updateVisualEffectBinding = (index: number, patch: VisualEffectBindingPatch) => {
    const nextBindings = clone(visualEffectBindings);
    const current = nextBindings[index];
    if (!current) return;
    const nextBinding: MoveVisualEffectBinding = {
      ...current,
      ...patch,
      anchor: patch.anchor === "" ? undefined : patch.anchor ?? current.anchor,
    };
    if (nextBinding.anchor === undefined) delete nextBinding.anchor;
    nextBindings[index] = nextBinding;
    setVisualEffectBindings(nextBindings);
  };

  const addVisualEffectBinding = () => {
    const definition = filteredVfxDefinitions[0] ?? battleVfxDefinitions[0];
    if (!definition) return;
    const nextBindings = [
      ...visualEffectBindings,
      {
        visualEffectId: definition.id,
        trigger: "moveUsed",
        anchor: definition.defaultAnchor,
      } satisfies MoveVisualEffectBinding,
    ];
    setPreviewVfxIndex(nextBindings.length - 1);
    setVisualEffectBindings(nextBindings);
  };

  const removeVisualEffectBinding = (index: number) => {
    const nextBindings = visualEffectBindings.filter((_, candidateIndex) => candidateIndex !== index);
    setPreviewVfxIndex(Math.max(0, Math.min(previewVfxIndex, nextBindings.length - 1)));
    setVisualEffectBindings(nextBindings);
  };

  const save = async (removeOverride = false) => {
    if (!selectedRow) return;
    setIsSaving(true);
    try {
      const nextOverride = removeOverride || isEmptyOverride(draftOverride) ? null : draftOverride;
      const payload = await readApiPayload(await fetch("/api/dev/move-editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          moveId: selectedRow.baseMove.id,
          override: nextOverride,
          removeOverride,
          expectedRevision: revision,
        }),
      }));
      if (!payload.move || !payload.revision) throw new Error("Move editor API did not return saved move.");
      setRevision(payload.revision);
      setMoves((current) => current.map((row) => row.baseMove.id === payload.move?.baseMove.id ? payload.move : row));
      setDraftOverride(clone(payload.move.override ?? {}));
      setDirty(false);
      setStatus(removeOverride ? "Override removed." : "Saved.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Save failed.");
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        save().catch(() => undefined);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision, selectedMoveId, draftOverride]);

  useEffect(() => {
    preloadBattleVfxFrames(selectedVfxDefinition);
  }, [selectedVfxDefinition]);

  return (
    <main className="grid h-screen grid-cols-[320px_1fr] bg-slate-100 text-slate-900">
      <aside className="grid min-h-0 grid-rows-[auto_1fr] border-r border-slate-300 bg-white">
        <div className="grid gap-3 border-b border-slate-200 p-4">
          <h1 className="text-lg font-bold">Move Editor</h1>
          <input className={inputClass} placeholder="Search name / MoveId" value={query} onChange={(event) => setQuery(event.target.value)} />
          <div className="grid grid-cols-3 gap-2">
            <select className={inputClass} value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as "all" | "common" | "unique")}>
              <option value="all">All</option>
              <option value="common">Common</option>
              <option value="unique">Unique</option>
            </select>
            <select className={inputClass} value={systemFilter} onChange={(event) => setSystemFilter(event.target.value as (typeof systems)[number])}>
              {systems.map((system) => <option key={system} value={system}>{system}</option>)}
            </select>
            <select className={inputClass} value={rankFilter} onChange={(event) => setRankFilter(event.target.value as (typeof ranks)[number])}>
              {ranks.map((rank) => <option key={rank} value={rank}>{rank}</option>)}
            </select>
          </div>
          <select className={inputClass} value={vfxFilter} onChange={(event) => setVfxFilter(event.target.value as (typeof vfxFilters)[number])}>
            {vfxFilters.map((filter) => (
              <option key={filter} value={filter}>
                {filter === "all"
                  ? "All VFX"
                  : filter === "with-vfx"
                    ? "VFXあり"
                    : filter === "without-vfx"
                      ? "VFXなし"
                      : "VFX Overrideあり"}
              </option>
            ))}
          </select>
          <div className="text-xs text-slate-500">{filteredMoves.length} moves / revision {revision.slice(0, 8)}</div>
        </div>
        <div className="min-h-0 overflow-auto">
          {filteredMoves.map(({ baseMove, effectiveMove: rowEffective, hasOverride, category }) => (
            <button
              key={baseMove.id}
              type="button"
              className={`grid w-full gap-1 border-b border-slate-100 px-4 py-3 text-left hover:bg-sky-50 ${baseMove.id === selectedMoveId ? "bg-sky-100" : ""}`}
              onClick={() => selectMove(baseMove.id)}
            >
              <span className="flex items-center justify-between gap-2 text-sm font-bold">
                <span>{baseMove.name}</span>
                <span className={`rounded px-2 py-0.5 text-xs ${hasOverride ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-500"}`}>{hasOverride ? "Override" : "Base"}</span>
              </span>
              <span className="text-xs text-slate-500">{baseMove.id}</span>
              <span className="text-xs text-slate-500">
                {category} / {baseMove.system} / {rowEffective.rank ?? "-"} / SP {rowEffective.spCost}
                {firstDamageMultiplier(rowEffective) ? ` / x${firstDamageMultiplier(rowEffective)}` : ""}
              </span>
              {category === "unique" ? (
                <span className="text-xs text-slate-500">
                  {baseMove.uniqueFoodName ?? "-"} / {baseMove.uniqueFoodId ?? "-"} / {baseMove.uniqueTier ?? "-"}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </aside>
      <section className="min-h-0 overflow-auto p-5">
        {!selectedRow || !effectiveMove ? (
          <div>No move selected.</div>
        ) : (
          <div className="mx-auto grid max-w-5xl gap-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">{selectedRow.baseMove.name}</h2>
                <p className="font-mono text-xs text-slate-500">{selectedRow.baseMove.id}</p>
                <p className="mt-1 text-sm text-slate-600">{selectedRow.baseMove.description}</p>
              </div>
              <div className="flex gap-2">
                <button className="rounded bg-slate-700 px-3 py-2 text-sm font-bold text-white" type="button" onClick={() => load().catch((error: unknown) => setStatus(error instanceof Error ? error.message : "Reload failed."))}>Reload</button>
                <button className="rounded bg-rose-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-40" type="button" disabled={isSaving || !selectedRow.hasOverride} onClick={() => save(true)}>Reset to Base</button>
                <button className="rounded bg-sky-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40" type="button" disabled={isSaving || !dirty} onClick={() => save(false)}>Save</button>
              </div>
            </div>
            <div className="rounded border border-slate-300 bg-white p-3 text-sm text-slate-700">{status}{dirty ? " / Unsaved changes" : ""}</div>

            <section className="grid gap-3 rounded border border-slate-200 bg-white p-4">
              <h3 className="font-bold">Base / Effective</h3>
              <div className="grid grid-cols-4 gap-3 text-sm">
                <div><strong>MoveId</strong><br />{selectedRow.baseMove.id}</div>
                <div><strong>System</strong><br />{selectedRow.baseMove.system}</div>
                <div><strong>Role</strong><br />{selectedRow.baseMove.role}</div>
                <div><strong>Target</strong><br />{effectiveMove.target}</div>
                <div><strong>Attribute</strong><br />{effectiveMove.attribute}</div>
                <div><strong>Base SP</strong><br />{selectedRow.baseMove.spCost}</div>
                <div><strong>Effective SP</strong><br />{effectiveMove.spCost}</div>
                <div><strong>Base VFX</strong><br />{baseVisualEffectBindings.length}</div>
                <div><strong>Current VFX</strong><br />{visualEffectBindings.length}{hasVfxOverride ? " / override" : ""}</div>
                <div><strong>Override</strong><br />{selectedRow.hasOverride ? "あり" : "なし"}</div>
                {selectedRow.category === "unique" ? (
                  <>
                    <div><strong>Food</strong><br />{selectedRow.baseMove.uniqueFoodName ?? "-"}</div>
                    <div><strong>FoodId</strong><br />{selectedRow.baseMove.uniqueFoodId ?? "-"}</div>
                    <div><strong>Unique Tier</strong><br />{selectedRow.baseMove.uniqueTier ?? "-"}</div>
                  </>
                ) : null}
              </div>
            </section>

            <section className="grid gap-3 rounded border border-slate-200 bg-white p-4">
              <h3 className="font-bold">Editable Balance</h3>
              <div className="grid grid-cols-4 gap-3">
                <Field label="SP">
                  <input className={inputClass} type="number" min="0" value={draftOverride.spCost ?? effectiveMove.spCost} onChange={(event) => setOverrideField("spCost", Number(event.target.value))} />
                </Field>
                <Field label="Accuracy">
                  <input className={inputClass} type="number" min="0" max="100" value={draftOverride.accuracy ?? effectiveMove.accuracy} onChange={(event) => setOverrideField("accuracy", Number(event.target.value))} />
                </Field>
                <Field label="Rank">
                  <select className={inputClass} value={draftOverride.rank ?? effectiveMove.rank ?? ""} onChange={(event) => setOverrideField("rank", event.target.value as MoveBalanceOverride["rank"])}>
                    <option value="">none</option>
                    {["D", "C", "B", "A", "S"].map((rank) => <option key={rank} value={rank}>{rank}</option>)}
                  </select>
                </Field>
                <Field label="Priority">
                  <input className={inputClass} type="number" value={draftOverride.priority ?? effectiveMove.priority ?? ""} onChange={(event) => setOverrideField("priority", numberOrUndefined(event.target.value))} />
                </Field>
                <Field label="Guaranteed Hit">
                  <input type="checkbox" checked={(draftOverride.guaranteedHit ?? effectiveMove.guaranteedHit) === true} onChange={(event) => setOverrideField("guaranteedHit", event.target.checked ? true : undefined)} />
                </Field>
                <Field label="Once Per Battle">
                  <input type="checkbox" checked={(draftOverride.oncePerBattle ?? effectiveMove.oncePerBattle) === true} onChange={(event) => setOverrideField("oncePerBattle", event.target.checked ? true : undefined)} />
                </Field>
                <Field label="Cooldown Turns">
                  <input className={inputClass} type="number" min="1" value={draftOverride.cooldownTurns ?? effectiveMove.cooldownTurns ?? ""} onChange={(event) => setOverrideField("cooldownTurns", numberOrUndefined(event.target.value))} />
                </Field>
              </div>
              <section className="grid gap-3 rounded border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="font-bold">Visual VFX</h4>
                  <div className="flex items-center gap-2">
                    <select className={inputClass} value={vfxCategoryFilter} onChange={(event) => setVfxCategoryFilter(event.target.value as (typeof vfxCategories)[number])}>
                      {vfxCategories.map((category) => <option key={category} value={category}>{category}</option>)}
                    </select>
                    <button className="rounded bg-sky-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40" disabled={battleVfxDefinitions.length < 1} onClick={addVisualEffectBinding} type="button">
                      Add VFX
                    </button>
                    <button className="rounded bg-slate-700 px-3 py-2 text-xs font-bold text-white" onClick={() => setVisualEffectBindings([])} type="button">
                      Set None
                    </button>
                  </div>
                </div>
                <div className="grid gap-1 rounded border border-slate-200 bg-white p-2 text-xs text-slate-600">
                  <div><strong>Base:</strong> {baseVisualEffectBindings.length > 0 ? baseVisualEffectBindings.map((binding) => `${binding.visualEffectId}:${binding.trigger}`).join(", ") : "None"}</div>
                  <div><strong>Current:</strong> {visualEffectBindings.length > 0 ? visualEffectBindings.map((binding) => `${binding.visualEffectId}:${binding.trigger}`).join(", ") : "None"}</div>
                </div>
                {visualEffectBindings.length < 1 ? (
                  <div className="rounded border border-dashed border-slate-300 bg-white p-3 text-xs text-slate-500">
                    No visual VFX bindings.
                  </div>
                ) : (
                  <div className="grid gap-2">
                    {visualEffectBindings.map((binding, index) => {
                      const definition = getBattleVfxDefinition(binding.visualEffectId);
                      const vfxOptions =
                        definition && !filteredVfxDefinitions.some((candidate) => candidate.id === definition.id)
                          ? [definition, ...filteredVfxDefinitions]
                          : filteredVfxDefinitions;
                      return (
                        <div className="grid gap-2 rounded border border-slate-200 bg-white p-3" key={`${binding.visualEffectId}-${index}`}>
                          <div className="grid grid-cols-[1.4fr_0.8fr_0.8fr_auto_auto] gap-2">
                            <Field label="VFX">
                              <select
                                className={inputClass}
                                value={binding.visualEffectId}
                                onChange={(event) => {
                                  const nextDefinition = getBattleVfxDefinition(event.target.value);
                                  updateVisualEffectBinding(index, {
                                    visualEffectId: event.target.value,
                                    anchor: nextDefinition?.defaultAnchor,
                                  });
                                }}
                              >
                                {vfxOptions.map((candidate) => (
                                  <option key={candidate.id} value={candidate.id}>
                                    {candidate.label} / {candidate.category}
                                  </option>
                                ))}
                              </select>
                            </Field>
                            <Field label="Trigger">
                              <select className={inputClass} value={binding.trigger} onChange={(event) => updateVisualEffectBinding(index, { trigger: event.target.value as MoveVisualEffectBinding["trigger"] })}>
                                {vfxTriggers.map((trigger) => <option key={trigger} value={trigger}>{trigger}</option>)}
                              </select>
                            </Field>
                            <Field label="Anchor">
                              <select className={inputClass} value={binding.anchor ?? ""} onChange={(event) => updateVisualEffectBinding(index, { anchor: event.target.value as MoveVisualEffectBinding["anchor"] })}>
                                {vfxAnchors.map((anchor) => <option key={anchor} value={anchor}>{anchor || `default (${definition?.defaultAnchor ?? "-"})`}</option>)}
                              </select>
                            </Field>
                            <button className="self-end rounded bg-slate-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-40" disabled={!definition} onClick={() => { setPreviewVfxIndex(index); setPreviewVfxKey((current) => current + 1); }} type="button">
                              Preview
                            </button>
                            <button className="self-end rounded bg-rose-600 px-3 py-2 text-xs font-bold text-white" onClick={() => removeVisualEffectBinding(index)} type="button">
                              Delete
                            </button>
                          </div>
                          <div className="text-xs text-slate-500">
                            {definition
                              ? `${definition.id} / ${definition.sourcePack} / ${definition.category} / ${definition.frames.length} frames / ${definition.fps}fps`
                              : "Unknown VFX"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="relative h-48 overflow-hidden rounded border border-slate-200 bg-slate-900">
                  <span className="absolute left-[20%] top-[55%] h-8 w-8 rounded-full bg-sky-300/70 text-center text-[10px] font-bold leading-8 text-slate-950">user</span>
                  <span className="absolute right-[20%] top-[55%] h-8 w-8 rounded-full bg-rose-300/70 text-center text-[10px] font-bold leading-8 text-slate-950">target</span>
                  <span className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-200/70 text-center text-[10px] font-bold leading-8 text-slate-950">screen</span>
                  {selectedVfxDefinition && previewVfxKey > 0 ? (
                    <BattleVfxPlayer
                      anchorPoint={
                        (previewVfxBinding?.anchor ?? selectedVfxDefinition.defaultAnchor) === "user"
                          ? { x: 160, y: 106 }
                          : (previewVfxBinding?.anchor ?? selectedVfxDefinition.defaultAnchor) === "target"
                            ? { x: 480, y: 106 }
                            : { x: 320, y: 96 }
                      }
                      definition={selectedVfxDefinition}
                      key={`${selectedVfxDefinition.id}:${previewVfxKey}`}
                      playKey={previewVfxKey}
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-xs text-slate-400">VFX Preview</div>
                  )}
                </div>
              </section>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Usage Scaling Property">
                  <select
                    className={inputClass}
                    value={(draftOverride.usageScaling ?? effectiveMove.usageScaling)?.property ?? ""}
                    onChange={(event) => {
                      const property = event.target.value;
                      setOverrideField("usageScaling", property ? { property: "damageMultiplier", perUse: 0.5, max: 4.5 } : undefined);
                    }}
                  >
                    <option value="">none</option>
                    <option value="damageMultiplier">damageMultiplier</option>
                  </select>
                </Field>
                <Field label="Per Use">
                  <input className={inputClass} type="number" step="0.1" value={(draftOverride.usageScaling ?? effectiveMove.usageScaling)?.perUse ?? ""} onChange={(event) => setOverrideField("usageScaling", { property: "damageMultiplier", perUse: Number(event.target.value), max: (draftOverride.usageScaling ?? effectiveMove.usageScaling)?.max ?? 4.5 })} />
                </Field>
                <Field label="Max">
                  <input className={inputClass} type="number" step="0.1" value={(draftOverride.usageScaling ?? effectiveMove.usageScaling)?.max ?? ""} onChange={(event) => setOverrideField("usageScaling", { property: "damageMultiplier", perUse: (draftOverride.usageScaling ?? effectiveMove.usageScaling)?.perUse ?? 0.5, max: Number(event.target.value) })} />
                </Field>
              </div>
            </section>

            <section className="grid gap-3 rounded border border-slate-200 bg-slate-50 p-4">
              <h3 className="font-bold">Effects</h3>
              <p className="text-xs text-slate-500">Editing an effect stores the effects array as the override diff for this MoveId. Complex nested conditional/random effects are shown safely; edit their simple child effects in source data in a later phase editor.</p>
              {effectiveMove.effects.map((effect, index) => (
                <EffectEditor key={`${effect.type}-${index}`} effect={effect} index={index} onChange={(nextEffect) => updateEffect(index, nextEffect)} />
              ))}
            </section>
          </div>
        )}
      </section>
    </main>
  );
};
