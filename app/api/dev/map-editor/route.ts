import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { FOOD_TOWN_INTERIOR_2D_MAP_OPTIONS } from "@/features/food-town/logic/foodTownInterior2DMapRegistry";
import { SAKURA_STAGE_2D_MAP_OPTIONS } from "@/features/sakura-stage/logic/sakuraStage2DMapRegistry";
import { parseStage2DMapDefinition } from "@/features/stage-2d/logic/stage2DMapDataValidation";
import type { Stage2DMapDefinition } from "@/features/stage-2d/logic/stage2DDefinition";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const sakuraMapDataDirectory = path.join(process.cwd(), "features", "sakura-stage", "data", "maps");
const foodTownMapDataDirectory = path.join(process.cwd(), "features", "food-town", "data", "maps");
const mapDataTargets = Object.fromEntries([
  ...SAKURA_STAGE_2D_MAP_OPTIONS.map((option) => [
    option.mapId,
    path.join(sakuraMapDataDirectory, option.fileName),
  ]),
  ...FOOD_TOWN_INTERIOR_2D_MAP_OPTIONS.map((option) => [
    option.mapId,
    path.join(foodTownMapDataDirectory, option.fileName),
  ]),
]);

const isSupportedMapId = (mapId: string): mapId is (typeof SAKURA_STAGE_2D_MAP_OPTIONS)[number]["mapId"] | (typeof FOOD_TOWN_INTERIOR_2D_MAP_OPTIONS)[number]["mapId"] =>
  Object.hasOwn(mapDataTargets, mapId);

const denyProduction = () =>
  Response.json({ error: "Map editor save API is only available in development." }, { status: 404 });

const toErrorMessage = (error: unknown) => (error instanceof Error ? error.message : "Unknown map editor API error.");
const revisionConflictMessage = "このMapは別の操作で更新されています。Reloadしてから再編集してください。";

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const createMapDataRevision = (source: string) => createHash("sha256").update(source).digest("hex");

const resolvePostPayload = (payload: unknown) => {
  if (isObjectRecord(payload) && "mapData" in payload) {
    return {
      expectedMapId: typeof payload.mapId === "string" ? payload.mapId : "",
      expectedRevision: typeof payload.expectedRevision === "string" ? payload.expectedRevision : "",
      mapDataSource: payload.mapData,
    };
  }
  return {
    expectedMapId: "",
    expectedRevision: "",
    mapDataSource: payload,
  };
};

const getNpc = (mapData: Stage2DMapDefinition, npcId: string) =>
  (mapData.npcs ?? []).find((npc) => npc.id === npcId) ?? null;

const getExit = (mapData: Stage2DMapDefinition, exitId: string) =>
  (mapData.exits ?? []).find((exit) => exit.id === exitId) ?? null;

const assertNoPrototypeEnemyEncounter = (mapData: Stage2DMapDefinition, mapLabel: string) => {
  if ((mapData.enemies ?? []).some((enemy) => enemy.encounterId === "sakura-shopping-white-rice")) {
    throw new Error(`${mapLabel} contains a prototype White Rice enemy encounter.`);
  }
};

const assertCanonicalSakuraMapData = (mapData: Stage2DMapDefinition) => {
  if (mapData.mapId === "sakura-entrance") {
    assertNoPrototypeEnemyEncounter(mapData, "Sakura entrance");
    if ((mapData.eventPoints ?? []).some((eventPoint) => eventPoint.eventId === "sakura-town-prince-ra-first-meeting")) {
      throw new Error("Prince Ra first meeting must not be saved as a Sakura entrance EventPoint.");
    }
  }

  if (mapData.mapId === "sakura-residential-area") {
    const princeRa = getNpc(mapData, "sakura-entrance-prince-ra");
    if (!princeRa || princeRa.foodId !== "food_ramen" || princeRa.hiddenWhenStoryFlagId !== "rival.princeRa.sakuraFirstMeetingCompleted") {
      throw new Error("Sakura residential area must keep the formal Prince Ra NPC settings.");
    }
    if ((mapData.eventPoints ?? []).some((eventPoint) => eventPoint.eventId === "sakura-town-prince-ra-first-meeting")) {
      throw new Error("Prince Ra first meeting must be triggered by StoryEvent autoStartMapId, not a residential EventPoint.");
    }
  }

  if (mapData.mapId === "sakura-mayor-house") {
    const mayor = getNpc(mapData, "sakura-town-mayor");
    if (!mayor || mayor.foodId !== "food_matsutake_soup" || mayor.displayName !== "サクラ町長") {
      throw new Error("Sakura mayor house must keep the formal mayor FoodId and displayName.");
    }
  }

  if (mapData.mapId === "sakura-shopping-street") {
    const exit = getExit(mapData, "exit-01");
    if (!exit || exit.destinationMapId !== "sakura-sacred-tree-plaza" || exit.destinationSpawnId !== "from-sakura-shopping-street") {
      throw new Error("Sakura shopping street must return to the formal sacred tree plaza SpawnPoint.");
    }
  }

  if (mapData.mapId === "sakura-bamboo-grove" || mapData.mapId === "sakura-sacred-tree-plaza") {
    assertNoPrototypeEnemyEncounter(mapData, mapData.mapId);
  }
};

export const GET = async (request: Request) => {
  try {
    if (process.env.NODE_ENV === "production") return denyProduction();
    const mapId = new URL(request.url).searchParams.get("mapId") ?? "";
    if (!isSupportedMapId(mapId)) return Response.json({ ok: false, error: "Unsupported mapId." }, { status: 400 });

    const source = await readFile(mapDataTargets[mapId], "utf8");
    const revision = createMapDataRevision(source);
    const mapData = parseStage2DMapDefinition(JSON.parse(source) as unknown);
    return Response.json({ ok: true, mapData, revision });
  } catch (error) {
    return Response.json({ ok: false, error: toErrorMessage(error) }, { status: 500 });
  }
};

export const POST = async (request: Request) => {
  try {
    if (process.env.NODE_ENV === "production") return denyProduction();
    const source = await request.text();
    if (source.trim().length === 0) {
      return Response.json({ ok: false, error: "Request body is empty." }, { status: 400 });
    }
    const { expectedMapId, expectedRevision, mapDataSource } = resolvePostPayload(JSON.parse(source) as unknown);
    if (expectedMapId.length === 0) {
      return Response.json({ ok: false, error: "Request mapId is required." }, { status: 400 });
    }
    const mapData = parseStage2DMapDefinition(mapDataSource);
    if (expectedMapId !== mapData.mapId) {
      return Response.json({ ok: false, error: "Request mapId does not match MapData mapId." }, { status: 400 });
    }
    if (!isSupportedMapId(mapData.mapId)) return Response.json({ ok: false, error: "Unsupported mapId." }, { status: 400 });
    assertCanonicalSakuraMapData(mapData);
    if (expectedRevision.length === 0) {
      return Response.json({ ok: false, error: revisionConflictMessage }, { status: 409 });
    }
    const currentSource = await readFile(mapDataTargets[mapData.mapId], "utf8");
    const currentRevision = createMapDataRevision(currentSource);
    if (expectedRevision !== currentRevision) {
      return Response.json({ ok: false, error: revisionConflictMessage, revision: currentRevision }, { status: 409 });
    }

    const nextSource = `${JSON.stringify(mapData, null, 2)}\n`;
    await writeFile(mapDataTargets[mapData.mapId], nextSource, "utf8");
    return Response.json({ ok: true, mapData, revision: createMapDataRevision(nextSource) });
  } catch (error) {
    return Response.json({ ok: false, error: toErrorMessage(error) }, { status: 400 });
  }
};
