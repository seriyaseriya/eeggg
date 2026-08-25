"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { getAllUniqueSkillDefinitions, uniqueSkillSummary } from "@/features/skills/data/uniqueSkills";
import type { UniqueLearnTiming, UniqueSkillDefinition, UniqueSkillRank } from "@/features/skills/types";

const rankLabels: Record<UniqueSkillRank, string> = {
  basic: "基本",
  popular: "人気",
  premium: "高級",
  golden: "黄金",
  goldenUpper: "黄金上層",
};

const learnTimingLabels: Record<UniqueLearnTiming, string> = {
  lv1: "Lv1",
  highLevel: "高Lv",
};

const pretty = (value: unknown) => JSON.stringify(value, null, 2);

const hasRuntimePath = (skill: UniqueSkillDefinition) =>
  skill.skillType === "active"
    ? (skill.moveEffects?.length ?? 0) > 0
    : (skill.passiveNodes?.length ?? 0) > 0 ||
      (skill.passiveTriggers?.length ?? 0) > 0 ||
      (skill.modifiers?.length ?? 0) > 0 ||
      skill.effects.some((effect) => effect.type !== "runtimeText");

export const UniqueSkillEditor = () => {
  const skills = getAllUniqueSkillDefinitions();
  const [query, setQuery] = useState("");
  const [rank, setRank] = useState<"all" | UniqueSkillRank>("all");
  const [skillType, setSkillType] = useState<"all" | "active" | "passive">("all");
  const [selectedId, setSelectedId] = useState(skills[0]?.id ?? "");

  const filteredSkills = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return skills.filter((skill) => {
      if (rank !== "all" && skill.rank !== rank) return false;
      if (skillType !== "all" && skill.skillType !== skillType) return false;
      if (normalizedQuery.length < 1) return true;
      return `${skill.id} ${skill.name} ${skill.foodId} ${skill.foodName} ${skill.foodGroupLabel} ${skill.raw.category} ${skill.raw.effect}`
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [query, rank, skillType, skills]);

  const selectedSkill = skills.find((skill) => skill.id === selectedId) ?? filteredSkills[0] ?? skills[0];

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-6 text-slate-100">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Unique Skill Editor V2</h1>
          <p className="mt-1 text-sm text-slate-400">
            Generated Unique Skill runtime viewer. Generated data is read-only; Skill ID is preserved from the formal unique move master.
          </p>
        </div>
        <div className="flex gap-2">
          <Link className="rounded border border-slate-700 px-3 py-2 text-sm hover:bg-slate-900" href="/dev/realtime-battle-lab">
            Battle Lab
          </Link>
          <Link className="rounded border border-slate-700 px-3 py-2 text-sm hover:bg-slate-900" href="/dev/common-skill-editor">
            Common Skill Editor
          </Link>
        </div>
      </header>

      <section className="mb-4 grid gap-3 rounded border border-slate-800 bg-slate-900 p-4 md:grid-cols-5">
        <Info label="Total" value={String(uniqueSkillSummary.total)} />
        <Info label="Active / Passive" value={`${uniqueSkillSummary.active} / ${uniqueSkillSummary.passive}`} />
        <Info label="Foods" value={String(uniqueSkillSummary.foods)} />
        <Info label="Unsupported" value={String(uniqueSkillSummary.unsupported)} />
        <Info label="Runtime executable" value={String(skills.filter(hasRuntimePath).length)} />
      </section>

      <section className="grid gap-4 lg:grid-cols-[400px_1fr]">
        <aside className="rounded border border-slate-800 bg-slate-900 p-4">
          <div className="mb-3 grid gap-2">
            <input
              className="rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              placeholder="Search ID / name / food / effect"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <select className="rounded border border-slate-700 bg-slate-950 px-2 py-2 text-sm" value={rank} onChange={(event) => setRank(event.target.value as "all" | UniqueSkillRank)}>
                <option value="all">All ranks</option>
                {Object.entries(rankLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <select className="rounded border border-slate-700 bg-slate-950 px-2 py-2 text-sm" value={skillType} onChange={(event) => setSkillType(event.target.value as "all" | "active" | "passive")}>
                <option value="all">All types</option>
                <option value="active">Active</option>
                <option value="passive">Passive</option>
              </select>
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
                <span className="text-xs text-slate-300">{skill.id} / {rankLabels[skill.rank]} / {skill.skillType} / {skill.foodName} / {learnTimingLabels[skill.learnTiming]}</span>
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
                <span className="rounded bg-slate-800 px-2 py-1 text-xs">{rankLabels[selectedSkill.rank]}</span>
                <span className="rounded bg-slate-800 px-2 py-1 text-xs">{selectedSkill.skillType}</span>
                <span className={`rounded px-2 py-1 text-xs ${hasRuntimePath(selectedSkill) ? "bg-emerald-800" : "bg-rose-800"}`}>
                  {hasRuntimePath(selectedSkill) ? "Runtime executable" : "No runtime path"}
                </span>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <Info label="Food" value={`${selectedSkill.foodName} / ${selectedSkill.foodId}`} />
                <Info label="Learn Timing" value={learnTimingLabels[selectedSkill.learnTiming]} />
                <Info label="Food Group" value={`${selectedSkill.foodGroupLabel} / ${selectedSkill.foodGroup}`} />
                <Info label="Category" value={`${selectedSkill.primaryCategory} / ${selectedSkill.raw.category}`} />
                <Info label="Tags" value={selectedSkill.tags.join(", ")} />
                <Info label="SP / Accuracy" value={`${selectedSkill.spCostMode === "allCurrent" ? "allCurrent" : selectedSkill.spCost ?? "-"} / ${selectedSkill.accuracy ?? "-"}`} />
              </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <JsonPanel title="Effects" value={selectedSkill.effects} />
              <JsonPanel title="Move Effects / Runtime Adapter" value={selectedSkill.moveEffects ?? []} />
              <JsonPanel title="Target Query / Auto-use" value={{ targetQuery: selectedSkill.targetQuery ?? null, autoUseCondition: selectedSkill.autoUseCondition ?? [] }} />
              <JsonPanel title="Passive Nodes" value={selectedSkill.passiveNodes ?? []} />
              <JsonPanel title="Passive Triggers / Modifiers" value={{ passiveTriggers: selectedSkill.passiveTriggers ?? [], modifiers: selectedSkill.modifiers ?? [] }} />
              <JsonPanel title="Resource / Repeat / Flags" value={{ resourceConsumption: selectedSkill.resourceConsumption ?? null, repeatRule: selectedSkill.repeatRule ?? null, specialFlags: selectedSkill.specialFlags ?? [] }} />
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
