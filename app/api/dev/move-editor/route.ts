import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  createMoveBalanceOverrideDiff,
  parseMoveBalanceOverride,
  parseMoveBalanceOverrides,
  resolveEffectiveMoveDefinition,
  type MoveBalanceOverride,
  type MoveBalanceOverrideMap,
} from "@/features/battle/logic/moveBalanceOverrides";
import { battleVfxDefinitions } from "@/features/battle-vfx/data/battleVfxDefinitions";
import { applyBaseMoveVfxAssignments } from "@/features/battle-vfx/data/moveVfxAssignments";
import type { MoveDefinition } from "@/features/battle/types";
import type { MoveId } from "@/features/game/types/ids";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const generatedCommonMovesPath = path.join(process.cwd(), "features", "battle", "data", "generated", "commonMoves.json");
const generatedUniqueMovesPath = path.join(process.cwd(), "features", "battle", "data", "generated", "uniqueMoves.json");
const moveBalanceOverridesPath = path.join(process.cwd(), "features", "battle", "data", "moveBalanceOverrides.json");
const conflictMessage = "This move master has been updated elsewhere. Reload before editing again.";

type GeneratedCommonMoveMaster = {
  moves: MoveDefinition[];
};

const createRevision = (source: string) => createHash("sha256").update(source).digest("hex");

const denyProduction = () =>
  Response.json({ ok: false, error: "Move editor API is only available in development." }, { status: 404 });

const toErrorMessage = (error: unknown) => (error instanceof Error ? error.message : "Unknown move editor API error.");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readGeneratedMoves = async (sourcePath: string, label: string) => {
  const source = await readFile(sourcePath, "utf8");
  const master = JSON.parse(source) as GeneratedCommonMoveMaster;
  if (!Array.isArray(master.moves)) throw new Error(`${label} does not contain moves.`);
  return master.moves;
};

const readBaseMoves = async () => {
  const commonMoves = await readGeneratedMoves(generatedCommonMovesPath, "generated commonMoves.json");
  const uniqueMoves = await readGeneratedMoves(generatedUniqueMovesPath, "generated uniqueMoves.json");
  return applyBaseMoveVfxAssignments([...commonMoves, ...uniqueMoves]);
};

const readOverrides = async (baseMoves: readonly MoveDefinition[]) => {
  const source = await readFile(moveBalanceOverridesPath, "utf8");
  const overrides = parseMoveBalanceOverrides(JSON.parse(source) as unknown, baseMoves);
  return { source, overrides, revision: createRevision(source) };
};

const createMoveRows = (baseMoves: readonly MoveDefinition[], overrides: MoveBalanceOverrideMap) =>
  baseMoves.map((baseMove) => {
    const override = overrides[baseMove.id];
    return {
      category: baseMove.isExclusive ? "unique" as const : "common" as const,
      baseMove,
      override: override ?? null,
      effectiveMove: resolveEffectiveMoveDefinition(baseMove, override),
      hasOverride: override !== undefined,
    };
  });

export const GET = async () => {
  try {
    if (process.env.NODE_ENV === "production") return denyProduction();
    const baseMoves = await readBaseMoves();
    const { overrides, revision } = await readOverrides(baseMoves);
    return Response.json({
      ok: true,
      categoryOptions: ["common", "unique"],
      moves: createMoveRows(baseMoves, overrides),
      overrides,
      revision,
      vfxDefinitions: battleVfxDefinitions.map(({ id, label, sourcePack, category, defaultAnchor }) => ({
        id,
        label,
        sourcePack,
        category,
        defaultAnchor,
      })),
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

    const moveId = typeof payload.moveId === "string" ? (payload.moveId as MoveId) : undefined;
    const expectedRevision = typeof payload.expectedRevision === "string" ? payload.expectedRevision : "";
    if (!moveId) return Response.json({ ok: false, error: "moveId is required." }, { status: 400 });
    if (!expectedRevision) return Response.json({ ok: false, error: conflictMessage }, { status: 409 });

    const baseMoves = await readBaseMoves();
    const baseMove = baseMoves.find((move) => move.id === moveId);
    if (!baseMove) return Response.json({ ok: false, error: `Unknown MoveId: ${moveId}.` }, { status: 400 });

    const { source: currentSource, overrides, revision: currentRevision } = await readOverrides(baseMoves);
    if (expectedRevision !== currentRevision) {
      return Response.json({ ok: false, error: conflictMessage, revision: currentRevision }, { status: 409 });
    }

    const nextOverrides: MoveBalanceOverrideMap = { ...overrides };
    if (payload.override === null || payload.removeOverride === true) {
      delete nextOverrides[moveId];
    } else {
      const parsedOverride = parseMoveBalanceOverride(payload.override, baseMove) as MoveBalanceOverride;
      const diffOverride = createMoveBalanceOverrideDiff(baseMove, parsedOverride);
      if (Object.keys(diffOverride).length === 0) delete nextOverrides[moveId];
      else nextOverrides[moveId] = diffOverride;
    }
    parseMoveBalanceOverrides(nextOverrides, baseMoves);

    const nextSource = `${JSON.stringify(nextOverrides, null, 2)}\n`;
    if (nextSource !== currentSource) await writeFile(moveBalanceOverridesPath, nextSource, "utf8");
    const nextRevision = createRevision(nextSource);
    const nextOverride = nextOverrides[moveId];
    return Response.json({
      ok: true,
      revision: nextRevision,
      overrides: nextOverrides,
      move: {
        category: baseMove.isExclusive ? "unique" : "common",
        baseMove,
        override: nextOverride ?? null,
        effectiveMove: resolveEffectiveMoveDefinition(baseMove, nextOverride),
        hasOverride: nextOverride !== undefined,
      },
    });
  } catch (error) {
    return Response.json({ ok: false, error: toErrorMessage(error) }, { status: 400 });
  }
};
