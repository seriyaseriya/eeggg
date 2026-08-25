"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { getAllCommonSkillDefinitions, commonSkillSummary } from "@/features/skills/data/commonSkills";
import type { CommonSkillDefinition, CommonSkillTier, CommonSkillType } from "@/features/skills/types";

const tierLabels: Record<CommonSkillTier, string> = {
  basic: "基本級",
  popular: "人気級",
  premium: "高級級",
  golden: "黄金級",
};

const typeLabels: Record<CommonSkillType, string> = {
  active: "Active",
  passive: "Passive",
};

const pretty = (value: unknown) => JSON.stringify(value, null, 2);

const hasRuntimePath = (skill: CommonSkillDefinition) =>
  skill.skillType === "active"
    ? (skill.moveEffects?.length ?? 0) > 0
    : (skill.passiveTriggers?.length ?? 0) > 0 ||
      (skill.modifiers?.length ?? 0) > 0 ||
      skill.effects.some((effect) => effect.type !== "runtimeText");

export const CommonSkillEditor = () => {
  const skills = getAllCommonSkillDefinitions();
  const [query, setQuery] = useState("");
  const [tier, setTier] = useState<"all" | CommonSkillTier>("all");
  const [skillType, setSkillType] = useState<"all" | CommonSkillType>("all");
  const [runtimeOnly, setRuntimeOnly] = useState(false);
  const [selectedId, setSelectedId] = useState(skills[0]?.id ?? "");

  const filteredSkills = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return skills.filter((skill) => {
      if (tier !== "all" && skill.tier !== tier) return false;
      if (skillType !== "all" && skill.skillType !== skillType) return false;
      if (runtimeOnly && !hasRuntimePath(skill)) return false;
      if (normalizedQuery.length < 1) return true;
      return `${skill.id} ${skill.name} ${skill.foodGroupLabel} ${skill.raw.category} ${skill.raw.effect}`
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [query, runtimeOnly, skillType, skills, tier]);

  const selectedSkill = skills.find((skill) => skill.id === selectedId) ?? filteredSkills[0] ?? skills[0];

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-6 text-slate-100">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Common Skill Editor V2</h1>
          <p className="mt-1 text-sm text-slate-400">
            Generated Common Skill runtime viewer. Generated data is read-only; overrides are reserved for a later phase.
          </p>
        </div>
        <div className="flex gap-2">
          <Link className="rounded border border-slate-700 px-3 py-2 text-sm hover:bg-slate-900" href="/dev/realtime-battle-lab">
            Battle Lab
          </Link>
          <Link className="rounded border border-slate-700 px-3 py-2 text-sm hover:bg-slate-900" href="/dev/realtime-move-editor">
            Realtime Move Editor
          </Link>
        </div>
      </header>

      <section className="mb-4 grid gap-3 rounded border border-slate-800 bg-slate-900 p-4 md:grid-cols-4">
        <div>
          <div className="text-xs text-slate-500">Total</div>
          <div className="text-xl font-semibold">{commonSkillSummary.total}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Active / Passive</div>
          <div className="text-xl font-semibold">{commonSkillSummary.active} / {commonSkillSummary.passive}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Unsupported</div>
          <div className="text-xl font-semibold">{commonSkillSummary.unsupported}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Runtime executable</div>
          <div className="text-xl font-semibold">{skills.filter(hasRuntimePath).length}</div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <aside className="rounded border border-slate-800 bg-slate-900 p-4">
          <div className="mb-3 grid gap-2">
            <input
              className="rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              placeholder="Search ID / name / effect"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div className="grid grid-cols-3 gap-2">
              <select className="rounded border border-slate-700 bg-slate-950 px-2 py-2 text-sm" value={tier} onChange={(event) => setTier(event.target.value as "all" | CommonSkillTier)}>
                <option value="all">All tiers</option>
                {Object.entries(tierLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <select className="rounded border border-slate-700 bg-slate-950 px-2 py-2 text-sm" value={skillType} onChange={(event) => setSkillType(event.target.value as "all" | CommonSkillType)}>
                <option value="all">All types</option>
                <option value="active">Active</option>
                <option value="passive">Passive</option>
              </select>
              <label className="flex items-center gap-2 rounded border border-slate-700 bg-slate-950 px-2 py-2 text-xs">
                <input checked={runtimeOnly} type="checkbox" onChange={(event) => setRuntimeOnly(event.target.checked)} />
                Runtime
              </label>
            </div>
          </div>
          <div className="max-h-[68vh] overflow-auto">
            {filteredSkills.map((skill) => (
              <button
                key={skill.id}
                className={`mb-1 grid w-full gap-1 rounded px-3 py-2 text-left text-sm ${selectedSkill?.id === skill.id ? "bg-emerald-700" : "bg-slate-950 hover:bg-slate-800"}`}
                onClick={() => setSelectedId(skill.id)}
                type="button"
              >
                <span className="font-semibold">{skill.name}</span>
                <span className="text-xs text-slate-300">{skill.id} / {tierLabels[skill.tier]} / {typeLabels[skill.skillType]} / {skill.foodGroupLabel}</span>
              </button>
            ))}
          </div>
        </aside>

        {selectedSkill ? (
          <section className="grid gap-4">
            <div className="rounded border border-slate-800 bg-slate-900 p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold">{selectedSkill.name}</h2>
                <span className="rounded bg-slate-800 px-2 py-1 text-xs">{selectedSkill.id}</span>
                <span className="rounded bg-slate-800 px-2 py-1 text-xs">{tierLabels[selectedSkill.tier]}</span>
                <span className="rounded bg-slate-800 px-2 py-1 text-xs">{typeLabels[selectedSkill.skillType]}</span>
                <span className={`rounded px-2 py-1 text-xs ${hasRuntimePath(selectedSkill) ? "bg-emerald-800" : "bg-rose-800"}`}>
                  {hasRuntimePath(selectedSkill) ? "Runtime executable" : "No runtime path"}
                </span>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <Info label="Food Group" value={`${selectedSkill.foodGroupLabel} / ${selectedSkill.foodGroup}`} />
                <Info label="Category" value={`${selectedSkill.primaryCategory} / ${selectedSkill.raw.category}`} />
                <Info label="Tags" value={selectedSkill.tags.join(", ")} />
                <Info label="SP / Accuracy" value={`${selectedSkill.spCost ?? "-"} / ${selectedSkill.accuracy ?? "-"}`} />
                <Info label="Target" value={selectedSkill.raw.target} />
                <Info label="Auto-use" value={(selectedSkill.autoUseCondition ?? []).map((condition) => condition.type).join(", ") || "-"} />
              </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <JsonPanel title="Effects" value={selectedSkill.effects} />
              <JsonPanel title="Move Effects / Runtime Adapter" value={selectedSkill.moveEffects ?? []} />
              <JsonPanel title="Target Query" value={selectedSkill.targetQuery ?? null} />
              <JsonPanel title="Passive Triggers" value={selectedSkill.passiveTriggers ?? []} />
              <JsonPanel title="Modifiers" value={selectedSkill.modifiers ?? []} />
              <JsonPanel title="Raw Master" value={selectedSkill.raw} />
            </div>
          </section>
        ) : null}
      </section>
    </main>
  );
};

const Info = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded bg-slate-950 p-3">
    <div className="text-xs text-slate-500">{label}</div>
    <div className="mt-1 break-words text-sm">{value}</div>
  </div>
);

const JsonPanel = ({ title, value }: { title: string; value: unknown }) => (
  <section className="rounded border border-slate-800 bg-slate-900 p-4">
    <h3 className="mb-2 text-sm font-semibold text-slate-300">{title}</h3>
    <pre className="max-h-80 overflow-auto rounded bg-slate-950 p-3 text-xs leading-relaxed text-slate-200">{pretty(value)}</pre>
  </section>
);
