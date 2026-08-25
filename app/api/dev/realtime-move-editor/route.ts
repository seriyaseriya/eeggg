import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import realtimeMoveDefinitionsMaster from "@/features/battle-realtime/data/generated/realtimeMoveDefinitions.json";
import {
  createRealtimeMoveOverrideDiff,
  parseRealtimeMoveOverride,
  parseRealtimeMoveOverrides,
  resolveEffectiveRealtimeMoveDefinition,
  type RealtimeMoveDefinition,
  type RealtimeMoveOverride,
  type RealtimeMoveOverrideMap,
} from "@/features/battle-realtime/logic/realtimeMoveOverrides";
import type { MoveId } from "@/features/game/types/ids";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const overridesPath = path.join(process.cwd(), "features", "battle-realtime", "data", "realtimeMoveOverrides.json");
const conflictMessage = "This realtime move override has been updated elsewhere. Reload before editing again.";

type RealtimeMoveMaster = {
  summary: {
    formalTotal: number;
    common: number;
    unique: number;
    unsupportedCount: number;
  };
  moves: RealtimeMoveDefinition[];
};

const baseMaster = realtimeMoveDefinitionsMaster as unknown as RealtimeMoveMaster;
const baseMoves = baseMaster.moves;

const createRevision = (source: string) => createHash("sha256").update(source).digest("hex");

const denyProduction = () =>
  Response.json({ ok: false, error: "Realtime move editor API is only available in development." }, { status: 404 });

const toErrorMessage = (error: unknown) => (error instanceof Error ? error.message : "Unknown realtime move editor API error.");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readOverrides = async () => {
  const source = await readFile(overridesPath, "utf8");
  const overrides = parseRealtimeMoveOverrides(JSON.parse(source) as unknown, baseMoves);
  return { source, overrides, revision: createRevision(source) };
};

const createRows = (overrides: RealtimeMoveOverrideMap) =>
  baseMoves.map((baseMove) => {
    const override = overrides[baseMove.id];
    return {
      category: baseMove.sourceMaster ?? (baseMove.isExclusive ? "unique" as const : "common" as const),
      baseMove,
      override: override ?? null,
      effectiveMove: resolveEffectiveRealtimeMoveDefinition(baseMove, override),
      hasOverride: override !== undefined,
    };
  });

export const GET = async () => {
  try {
    if (process.env.NODE_ENV === "production") return denyProduction();
    const { overrides, revision } = await readOverrides();
    return Response.json({
      ok: true,
      summary: baseMaster.summary,
      moves: createRows(overrides),
      overrides,
      revision,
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

    const baseMove = baseMoves.find((move) => move.id === moveId);
    if (!baseMove) return Response.json({ ok: false, error: `Unknown realtime MoveId: ${moveId}.` }, { status: 400 });

    const { source: currentSource, overrides, revision: currentRevision } = await readOverrides();
    if (expectedRevision !== currentRevision) {
      return Response.json({ ok: false, error: conflictMessage, revision: currentRevision }, { status: 409 });
    }

    const nextOverrides: RealtimeMoveOverrideMap = { ...overrides };
    if (payload.reset === true || payload.override === null) {
      delete nextOverrides[moveId];
    } else {
      const parsedOverride = parseRealtimeMoveOverride(payload.override, baseMove) as RealtimeMoveOverride;
      const diff = createRealtimeMoveOverrideDiff(baseMove, parsedOverride);
      if (Object.keys(diff).length === 0) delete nextOverrides[moveId];
      else nextOverrides[moveId] = diff;
    }

    parseRealtimeMoveOverrides(nextOverrides, baseMoves);
    const nextSource = `${JSON.stringify(nextOverrides, null, 2)}\n`;
    if (nextSource !== currentSource) await writeFile(overridesPath, nextSource, "utf8");
    const nextRevision = createRevision(nextSource);
    const nextOverride = nextOverrides[moveId];

    return Response.json({
      ok: true,
      revision: nextRevision,
      overrides: nextOverrides,
      move: {
        category: baseMove.sourceMaster ?? (baseMove.isExclusive ? "unique" : "common"),
        baseMove,
        override: nextOverride ?? null,
        effectiveMove: resolveEffectiveRealtimeMoveDefinition(baseMove, nextOverride),
        hasOverride: nextOverride !== undefined,
      },
    });
  } catch (error) {
    return Response.json({ ok: false, error: toErrorMessage(error) }, { status: 400 });
  }
};
