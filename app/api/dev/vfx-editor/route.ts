import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  applyBattleVfxDefinitionOverrides,
  baseBattleVfxDefinitions,
  battleVfxAnchors,
  battleVfxCategories,
  createBattleVfxDefinitionOverrideDiff,
  parseBattleVfxDefinitionOverride,
  parseBattleVfxDefinitionOverrides,
} from "@/features/battle-vfx/data/battleVfxDefinitions";
import moveVfxAssignmentRegistrySource from "@/features/battle-vfx/data/generated/moveVfxAssignments.json";
import type { BattleVfxDefinitionOverrideMap } from "@/features/battle-vfx/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const overridesPath = path.join(process.cwd(), "features", "battle-vfx", "data", "battleVfxOverrides.json");
const conflictMessage = "This VFX registry override has been updated elsewhere. Reload before editing again.";

type MoveVfxAssignmentRegistrySource = {
  common?: { total: number };
  unique?: { total: number };
  assignments?: Record<string, { visualEffectId: string }[]>;
};

const createRevision = (source: string) => createHash("sha256").update(source).digest("hex");

const denyProduction = () =>
  Response.json({ ok: false, error: "VFX editor API is only available in development." }, { status: 404 });

const toErrorMessage = (error: unknown) => (error instanceof Error ? error.message : "Unknown VFX editor API error.");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readOverrides = async () => {
  const source = await readFile(overridesPath, "utf8");
  const overrides = parseBattleVfxDefinitionOverrides(JSON.parse(source) as unknown, baseBattleVfxDefinitions);
  return { source, overrides, revision: createRevision(source) };
};

const buildUsageCounts = () => {
  const registry = moveVfxAssignmentRegistrySource as unknown as MoveVfxAssignmentRegistrySource;
  const commonTotal = registry.common?.total ?? 231;
  const entries = Object.entries(registry.assignments ?? {});
  const counts: Record<string, { total: number; common: number; unique: number }> = {};
  entries.forEach(([moveId, bindings], index) => {
    const bucket = index < commonTotal || moveId.startsWith("move_common_") ? "common" : "unique";
    const usedInMove = new Set(bindings.map((binding) => binding.visualEffectId));
    for (const visualEffectId of usedInMove) {
      const current = counts[visualEffectId] ?? { total: 0, common: 0, unique: 0 };
      current.total += 1;
      current[bucket] += 1;
      counts[visualEffectId] = current;
    }
  });
  return counts;
};

export const GET = async () => {
  try {
    if (process.env.NODE_ENV === "production") return denyProduction();
    const { overrides, revision } = await readOverrides();
    return Response.json({
      ok: true,
      baseDefinitions: baseBattleVfxDefinitions,
      overrides,
      effectiveDefinitions: applyBattleVfxDefinitionOverrides(baseBattleVfxDefinitions, overrides),
      usageCounts: buildUsageCounts(),
      revision,
      categoryOptions: battleVfxCategories,
      anchorOptions: battleVfxAnchors,
    });
  } catch (error) {
    return Response.json({ ok: false, error: toErrorMessage(error) }, { status: 500 });
  }
};

export const POST = async (request: Request) => {
  try {
    if (process.env.NODE_ENV === "production") return denyProduction();
    const source = await request.text();
    if (source.trim().length === 0) return Response.json({ ok: false, error: "Request body is empty." }, { status: 400 });
    const payload = JSON.parse(source) as unknown;
    if (!isRecord(payload)) return Response.json({ ok: false, error: "Request body must be an object." }, { status: 400 });

    const vfxId = typeof payload.vfxId === "string" ? payload.vfxId : "";
    const expectedRevision = typeof payload.expectedRevision === "string" ? payload.expectedRevision : "";
    if (!vfxId) return Response.json({ ok: false, error: "vfxId is required." }, { status: 400 });
    if (!expectedRevision) return Response.json({ ok: false, error: conflictMessage }, { status: 409 });

    const baseDefinition = baseBattleVfxDefinitions.find((definition) => definition.id === vfxId);
    if (!baseDefinition) return Response.json({ ok: false, error: `Unknown VFX id: ${vfxId}.` }, { status: 400 });

    const { source: currentSource, overrides, revision: currentRevision } = await readOverrides();
    if (expectedRevision !== currentRevision) {
      return Response.json({ ok: false, error: conflictMessage, revision: currentRevision }, { status: 409 });
    }

    const nextOverrides: BattleVfxDefinitionOverrideMap = { ...overrides };
    if (payload.reset === true || payload.override === null) {
      delete nextOverrides[vfxId];
    } else {
      const parsed = parseBattleVfxDefinitionOverride(payload.override, baseDefinition, vfxId);
      const diff = createBattleVfxDefinitionOverrideDiff(baseDefinition, parsed);
      if (Object.keys(diff).length === 0) delete nextOverrides[vfxId];
      else nextOverrides[vfxId] = diff;
    }

    parseBattleVfxDefinitionOverrides(nextOverrides, baseBattleVfxDefinitions);
    const nextSource = `${JSON.stringify(nextOverrides, null, 2)}\n`;
    if (nextSource !== currentSource) await writeFile(overridesPath, nextSource, "utf8");
    const nextRevision = createRevision(nextSource);

    return Response.json({
      ok: true,
      revision: nextRevision,
      overrides: nextOverrides,
      effectiveDefinitions: applyBattleVfxDefinitionOverrides(baseBattleVfxDefinitions, nextOverrides),
      usageCounts: buildUsageCounts(),
    });
  } catch (error) {
    return Response.json({ ok: false, error: toErrorMessage(error) }, { status: 400 });
  }
};
