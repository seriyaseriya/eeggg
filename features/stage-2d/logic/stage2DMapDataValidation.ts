import { foodId } from "@/features/game/types/ids";
import type { DialogueCharacterId, DialogueReaction } from "@/features/dialogue/logic/dialogueTypes";
import type {
  Stage2DMapDefinition,
  Stage2DFacing,
  Stage2DDialogueOverrideDefinition,
  Stage2DPlayerPerspectiveDefinition,
  Stage2DPoint,
  Stage2DRect,
  Stage2DWalkMaskDefinition,
} from "@/features/stage-2d/logic/stage2DDefinition";
import { getStage2DMapAssetWarnings } from "@/features/stage-2d/logic/stage2DMapValidation";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asString = (value: unknown, path: string): string => {
  if (typeof value !== "string") throw new Error(`${path} must be a string.`);
  return value;
};

const asOptionalString = (value: unknown, path: string): string | undefined => {
  if (value === undefined) return undefined;
  return asString(value, path);
};

const dialogueCharacterIds = new Set<string>([
  "hero-tamagou",
  "clock-madam",
  "simmered-flounder",
  "toast",
  "curry",
  "bread",
  "egg-sandwich",
  "fried-chicken",
  "white-rice",
  "pudding",
  "milk",
  "cheese",
  "tomato",
  "ramen",
  "fried-egg",
  "jelly",
  "conveyor-sushi",
  "matsutake-soup",
]);
const dialogueReactions = new Set<string>(["exclamation", "question", "surprise"]);

const asOptionalDialogueCharacterId = (value: unknown, path: string): DialogueCharacterId | undefined => {
  const characterId = asOptionalString(value, path);
  if (characterId === undefined) return undefined;
  if (!dialogueCharacterIds.has(characterId)) throw new Error(`${path} must be a known dialogue character id.`);
  return characterId as DialogueCharacterId;
};

const asOptionalDialogueReaction = (value: unknown, path: string): DialogueReaction | undefined => {
  const reaction = asOptionalString(value, path);
  if (reaction === undefined) return undefined;
  if (!dialogueReactions.has(reaction)) throw new Error(`${path} must be a known dialogue reaction.`);
  return reaction as DialogueReaction;
};

const asNumber = (value: unknown, path: string): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${path} must be a finite number.`);
  return value;
};

const asPositiveNumber = (value: unknown, path: string): number => {
  const numberValue = asNumber(value, path);
  if (numberValue <= 0) throw new Error(`${path} must be greater than 0.`);
  return numberValue;
};

const asBoolean = (value: unknown, path: string): boolean => {
  if (typeof value !== "boolean") throw new Error(`${path} must be a boolean.`);
  return value;
};

const asArray = (value: unknown, path: string): unknown[] => {
  if (!Array.isArray(value)) throw new Error(`${path} must be an array.`);
  return value;
};

const parsePoint = (value: unknown, path: string): Stage2DPoint => {
  if (!isRecord(value)) throw new Error(`${path} must be an object.`);
  return {
    x: asNumber(value.x, `${path}.x`),
    y: asNumber(value.y, `${path}.y`),
  };
};

const parseRect = (value: unknown, path: string): Stage2DRect => {
  if (!isRecord(value)) throw new Error(`${path} must be an object.`);
  return {
    x: asNumber(value.x, `${path}.x`),
    y: asNumber(value.y, `${path}.y`),
    width: asPositiveNumber(value.width, `${path}.width`),
    height: asPositiveNumber(value.height, `${path}.height`),
  };
};

const assertPointInsideMap = (point: Stage2DPoint, width: number, height: number, path: string) => {
  if (point.x < 0 || point.x > width || point.y < 0 || point.y > height) {
    throw new Error(`${path} must be inside the map bounds.`);
  }
};

const assertRectInsideMap = (rect: Stage2DRect, width: number, height: number, path: string) => {
  if (rect.x < 0 || rect.y < 0 || rect.x + rect.width > width || rect.y + rect.height > height) {
    throw new Error(`${path} must be inside the map bounds.`);
  }
};

const assertUniqueIds = (items: readonly { id: string }[], path: string) => {
  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.id)) throw new Error(`${path} contains duplicate id: ${item.id}`);
    ids.add(item.id);
  }
};

const parseDialogueOverrides = (value: unknown): Record<string, Stage2DDialogueOverrideDefinition> | undefined => {
  if (value === undefined) return undefined;
  if (!isRecord(value)) throw new Error("dialogueOverrides must be an object.");
  return Object.fromEntries(
    Object.entries(value).map(([dialogueId, override], index) => {
      if (!isRecord(override)) throw new Error(`dialogueOverrides[${index}] must be an object.`);
      const lines = asArray(override.lines, `dialogueOverrides.${dialogueId}.lines`).map((line, lineIndex) => {
        if (typeof line === "string") return line;
        if (!isRecord(line)) throw new Error(`dialogueOverrides.${dialogueId}.lines[${lineIndex}] must be a string or an object.`);
        return {
          speakerId: asOptionalDialogueCharacterId(line.speakerId, `dialogueOverrides.${dialogueId}.lines[${lineIndex}].speakerId`),
          speakerName: asOptionalString(line.speakerName, `dialogueOverrides.${dialogueId}.lines[${lineIndex}].speakerName`),
          text: asString(line.text, `dialogueOverrides.${dialogueId}.lines[${lineIndex}].text`),
          voiceId: asOptionalString(line.voiceId, `dialogueOverrides.${dialogueId}.lines[${lineIndex}].voiceId`),
          reaction: asOptionalDialogueReaction(line.reaction, `dialogueOverrides.${dialogueId}.lines[${lineIndex}].reaction`),
        };
      });
      return [
        dialogueId,
        {
          speakerName: asString(override.speakerName, `dialogueOverrides.${dialogueId}.speakerName`),
          lines,
        },
      ];
    }),
  );
};

const parsePlayerPerspective = (
  value: unknown,
  mapHeight: number,
): Stage2DPlayerPerspectiveDefinition => {
  if (value === undefined) {
    return {
      enabled: true,
      farY: 0,
      nearY: mapHeight,
      farScale: 0.65,
      nearScale: 1,
    };
  }
  if (!isRecord(value)) throw new Error("playerPerspective must be an object.");
  const farY = asNumber(value.farY, "playerPerspective.farY");
  const nearY = asNumber(value.nearY, "playerPerspective.nearY");
  if (nearY <= farY) throw new Error("playerPerspective.nearY must be greater than playerPerspective.farY.");
  return {
    enabled: asBoolean(value.enabled, "playerPerspective.enabled"),
    farY,
    nearY,
    farScale: asPositiveNumber(value.farScale, "playerPerspective.farScale"),
    nearScale: asPositiveNumber(value.nearScale, "playerPerspective.nearScale"),
  };
};

const parseWalkMask = (value: unknown): Stage2DWalkMaskDefinition => {
  if (!isRecord(value)) throw new Error("walkMask must be an object.");
  const type = asString(value.type, "walkMask.type");
  const width = asPositiveNumber(value.width, "walkMask.width");
  const height = asPositiveNumber(value.height, "walkMask.height");
  if (type === "image") {
    return {
      type,
      src: asString(value.src, "walkMask.src"),
      width,
      height,
    };
  }
  if (type !== "prototype") throw new Error("walkMask.type must be prototype or image.");
  return {
    type,
    width,
    height,
    walkableRects: asArray(value.walkableRects, "walkMask.walkableRects").map((rect, index) =>
      parseRect(rect, `walkMask.walkableRects[${index}]`),
    ),
  };
};

export const parseStage2DMapDefinition = (value: unknown): Stage2DMapDefinition => {
  if (!isRecord(value)) throw new Error("MapData must be an object.");
  const background = isRecord(value.background) ? value.background : null;
  if (!background) throw new Error("background must be an object.");
  const backgroundDefinition = {
    src: asString(background.src, "background.src"),
    width: asPositiveNumber(background.width, "background.width"),
    height: asPositiveNumber(background.height, "background.height"),
  };
  const walkMask = parseWalkMask(value.walkMask);
  const playerSpawnSource = isRecord(value.playerSpawn) ? value.playerSpawn : null;
  if (!playerSpawnSource) throw new Error("playerSpawn must be an object.");
  const playerSpawnFacing = asString(playerSpawnSource.facing, "playerSpawn.facing");
  if (playerSpawnFacing !== "left" && playerSpawnFacing !== "right") {
    throw new Error("playerSpawn.facing must be left or right.");
  }
  const playerSpawn = {
    ...parsePoint(playerSpawnSource, "playerSpawn"),
    facing: playerSpawnFacing as Stage2DFacing,
  };

  const mapDefinition: Stage2DMapDefinition = {
    mapId: asString(value.mapId, "mapId"),
    background: backgroundDefinition,
    walkMask,
    foreground: value.foreground === null || value.foreground === undefined
      ? null
      : {
          src: asString(isRecord(value.foreground) ? value.foreground.src : undefined, "foreground.src"),
          width: asPositiveNumber(isRecord(value.foreground) ? value.foreground.width : undefined, "foreground.width"),
          height: asPositiveNumber(isRecord(value.foreground) ? value.foreground.height : undefined, "foreground.height"),
        },
    dialogueOverrides: parseDialogueOverrides(value.dialogueOverrides),
    playerSpawn,
    playerScale: value.playerScale === undefined ? 1 : asPositiveNumber(value.playerScale, "playerScale"),
    playerPerspective: parsePlayerPerspective(value.playerPerspective, backgroundDefinition.height),
    playerMoveSpeedMultiplier: value.playerMoveSpeedMultiplier === undefined
      ? 1
      : asPositiveNumber(value.playerMoveSpeedMultiplier, "playerMoveSpeedMultiplier"),
    verticalSpeedMultiplier: value.verticalSpeedMultiplier === undefined
      ? 0.5
      : asPositiveNumber(value.verticalSpeedMultiplier, "verticalSpeedMultiplier"),
    playerRadius: asPositiveNumber(value.playerRadius, "playerRadius"),
    playerSpeedPixelsPerSecond: asPositiveNumber(value.playerSpeedPixelsPerSecond, "playerSpeedPixelsPerSecond"),
    spawnPoints: asArray(value.spawnPoints ?? [], "spawnPoints").map((spawn, index) => {
      if (!isRecord(spawn)) throw new Error(`spawnPoints[${index}] must be an object.`);
      const facing = asString(spawn.facing, `spawnPoints[${index}].facing`);
      if (facing !== "left" && facing !== "right") throw new Error(`spawnPoints[${index}].facing must be left or right.`);
      return {
        id: asString(spawn.id, `spawnPoints[${index}].id`),
        position: parsePoint(spawn.position, `spawnPoints[${index}].position`),
        facing: facing as Stage2DFacing,
      };
    }),
    npcs: asArray(value.npcs ?? [], "npcs").map((npc, index) => {
      if (!isRecord(npc)) throw new Error(`npcs[${index}] must be an object.`);
      return {
        id: asString(npc.id, `npcs[${index}].id`),
        foodId: foodId(asString(npc.foodId, `npcs[${index}].foodId`)),
        position: parsePoint(npc.position, `npcs[${index}].position`),
        displayName: asOptionalString(npc.displayName, `npcs[${index}].displayName`),
        displayScale: npc.displayScale === undefined ? undefined : asPositiveNumber(npc.displayScale, `npcs[${index}].displayScale`),
        dialogueId: asOptionalString(npc.dialogueId, `npcs[${index}].dialogueId`),
        interactionRadius: npc.interactionRadius === undefined ? undefined : asPositiveNumber(npc.interactionRadius, `npcs[${index}].interactionRadius`),
        battleEncounterId: asOptionalString(npc.battleEncounterId, `npcs[${index}].battleEncounterId`),
        battleRequiredProgress: asOptionalString(npc.battleRequiredProgress, `npcs[${index}].battleRequiredProgress`),
        preBattleDialogueId: asOptionalString(npc.preBattleDialogueId, `npcs[${index}].preBattleDialogueId`),
        postVictoryDialogueId: asOptionalString(npc.postVictoryDialogueId, `npcs[${index}].postVictoryDialogueId`),
        postStoryDialogueId: asOptionalString(npc.postStoryDialogueId, `npcs[${index}].postStoryDialogueId`),
        postStoryRequiredFlagId: asOptionalString(npc.postStoryRequiredFlagId, `npcs[${index}].postStoryRequiredFlagId`),
        storyEventIds: npc.storyEventIds === undefined
          ? undefined
          : asArray(npc.storyEventIds, `npcs[${index}].storyEventIds`).map((eventId, eventIndex) =>
              asString(eventId, `npcs[${index}].storyEventIds[${eventIndex}]`),
            ),
        storyVictoryFlagId: asOptionalString(npc.storyVictoryFlagId, `npcs[${index}].storyVictoryFlagId`),
        hiddenWhenStoryFlagId: asOptionalString(npc.hiddenWhenStoryFlagId, `npcs[${index}].hiddenWhenStoryFlagId`),
      };
    }),
    enemies: asArray(value.enemies ?? [], "enemies").map((enemy, index) => {
      if (!isRecord(enemy)) throw new Error(`enemies[${index}] must be an object.`);
      return {
        id: asString(enemy.id, `enemies[${index}].id`),
        foodId: foodId(asString(enemy.foodId, `enemies[${index}].foodId`)),
        displayName: asOptionalString(enemy.displayName, `enemies[${index}].displayName`),
        encounterId: asString(enemy.encounterId, `enemies[${index}].encounterId`),
        spawnPosition: parsePoint(enemy.spawnPosition, `enemies[${index}].spawnPosition`),
        detectRadius: asPositiveNumber(enemy.detectRadius, `enemies[${index}].detectRadius`),
        chaseRadius: asPositiveNumber(enemy.chaseRadius, `enemies[${index}].chaseRadius`),
        contactRadius: asPositiveNumber(enemy.contactRadius, `enemies[${index}].contactRadius`),
        moveSpeedPixelsPerSecond: asPositiveNumber(enemy.moveSpeedPixelsPerSecond, `enemies[${index}].moveSpeedPixelsPerSecond`),
      };
    }),
    exits: asArray(value.exits ?? [], "exits").map((exit, index) => {
      if (!isRecord(exit)) throw new Error(`exits[${index}] must be an object.`);
      return {
        id: asString(exit.id, `exits[${index}].id`),
        label: asOptionalString(exit.label, `exits[${index}].label`),
        bounds: parseRect(exit.bounds, `exits[${index}].bounds`),
        destinationMapId: asString(exit.destinationMapId, `exits[${index}].destinationMapId`),
        destinationSpawnId: asString(exit.destinationSpawnId, `exits[${index}].destinationSpawnId`),
        confirmBeforeMove: exit.confirmBeforeMove === undefined ? undefined : asBoolean(exit.confirmBeforeMove, `exits[${index}].confirmBeforeMove`),
        confirmMessage: asOptionalString(exit.confirmMessage, `exits[${index}].confirmMessage`),
        requiredStoryFlagId: asOptionalString(exit.requiredStoryFlagId, `exits[${index}].requiredStoryFlagId`),
        lockedDialogueId: asOptionalString(exit.lockedDialogueId, `exits[${index}].lockedDialogueId`),
      };
    }),
    eventPoints: asArray(value.eventPoints ?? [], "eventPoints").map((eventPoint, index) => {
      if (!isRecord(eventPoint)) throw new Error(`eventPoints[${index}] must be an object.`);
      const activation = asString(eventPoint.activation, `eventPoints[${index}].activation`);
      if (activation !== "auto" && activation !== "interact") {
        throw new Error(`eventPoints[${index}].activation must be auto or interact.`);
      }
      return {
        id: asString(eventPoint.id, `eventPoints[${index}].id`),
        label: asOptionalString(eventPoint.label, `eventPoints[${index}].label`),
        eventId: asString(eventPoint.eventId, `eventPoints[${index}].eventId`),
        activation,
        bounds: parseRect(eventPoint.bounds, `eventPoints[${index}].bounds`),
      };
    }),
    safeAreas: asArray(value.safeAreas ?? [], "safeAreas").map((safeArea, index) => {
      if (!isRecord(safeArea)) throw new Error(`safeAreas[${index}] must be an object.`);
      return {
        id: asString(safeArea.id, `safeAreas[${index}].id`),
        label: asOptionalString(safeArea.label, `safeAreas[${index}].label`),
        bounds: parseRect(safeArea.bounds, `safeAreas[${index}].bounds`),
      };
    }),
  };

  const { width, height } = mapDefinition.background;
  assertPointInsideMap(mapDefinition.playerSpawn, width, height, "playerSpawn");
  mapDefinition.spawnPoints?.forEach((spawn, index) => assertPointInsideMap(spawn.position, width, height, `spawnPoints[${index}].position`));
  mapDefinition.npcs?.forEach((npc, index) => assertPointInsideMap(npc.position, width, height, `npcs[${index}].position`));
  mapDefinition.enemies?.forEach((enemy, index) => assertPointInsideMap(enemy.spawnPosition, width, height, `enemies[${index}].spawnPosition`));
  mapDefinition.exits?.forEach((exit, index) => assertRectInsideMap(exit.bounds, width, height, `exits[${index}].bounds`));
  mapDefinition.eventPoints?.forEach((eventPoint, index) => assertRectInsideMap(eventPoint.bounds, width, height, `eventPoints[${index}].bounds`));
  mapDefinition.safeAreas?.forEach((safeArea, index) => assertRectInsideMap(safeArea.bounds, width, height, `safeAreas[${index}].bounds`));
  assertUniqueIds(mapDefinition.spawnPoints ?? [], "spawnPoints");
  assertUniqueIds(mapDefinition.npcs ?? [], "npcs");
  assertUniqueIds(mapDefinition.enemies ?? [], "enemies");
  assertUniqueIds(mapDefinition.exits ?? [], "exits");
  assertUniqueIds(mapDefinition.eventPoints ?? [], "eventPoints");
  assertUniqueIds(mapDefinition.safeAreas ?? [], "safeAreas");
  const assetWarnings = getStage2DMapAssetWarnings(mapDefinition);
  if (assetWarnings.length > 0) throw new Error(assetWarnings.join(" "));

  return mapDefinition;
};
