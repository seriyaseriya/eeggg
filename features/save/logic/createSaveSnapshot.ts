import type { PlayerSaveData, SavedStageExplorationState, SavedWorldLocation } from "@/features/save/types";

export type CreateSaveSnapshotInput = {
  saveData: PlayerSaveData;
  worldLocation: SavedWorldLocation;
  stageExplorationState?: SavedStageExplorationState | null;
};

const assertFinitePosition = (position: SavedWorldLocation["position"], path: string) => {
  if (!position) return;
  if (!Number.isFinite(position.x) || !Number.isFinite(position.y) || !Number.isFinite(position.z)) {
    throw new RangeError(`${path} must contain finite coordinates.`);
  }
};

const cloneWorldLocation = (location: SavedWorldLocation): SavedWorldLocation => {
  assertFinitePosition(location.position, "worldLocation.position");

  return {
    destination: location.destination,
    stageId: location.stageId,
    mapId: location.mapId,
    position: location.position
      ? {
          x: location.position.x,
          y: location.position.y,
          z: location.position.z,
        }
      : undefined,
  };
};

const cloneStringArray = (values: readonly string[]) => [...values];

const cloneStageExplorationState = (state: SavedStageExplorationState): SavedStageExplorationState => {
  if (state.playerPosition.length !== 3 || state.playerPosition.some((coordinate) => !Number.isFinite(coordinate))) {
    throw new RangeError("stageExplorationState.playerPosition must contain 3 finite coordinates.");
  }

  return {
    stageId: state.stageId,
    currentMapId: state.currentMapId,
    playerPosition: [state.playerPosition[0], state.playerPosition[1], state.playerPosition[2]],
    defeatedEnemySymbolIds: cloneStringArray(state.defeatedEnemySymbolIds),
    openedChestIds: cloneStringArray(state.openedChestIds),
    sparringVictoryIds: cloneStringArray(state.sparringVictoryIds),
    defeatedBossGateIds: cloneStringArray(state.defeatedBossGateIds),
  };
};

const mergeStageExplorationState = (
  states: readonly SavedStageExplorationState[],
  nextState: SavedStageExplorationState | null | undefined,
): readonly SavedStageExplorationState[] => {
  if (!nextState) return states.map(cloneStageExplorationState);

  const clonedNextState = cloneStageExplorationState(nextState);
  const replacedStates = states.filter((state) => state.stageId !== clonedNextState.stageId).map(cloneStageExplorationState);
  return [...replacedStates, clonedNextState];
};

export const createSaveSnapshot = ({
  saveData,
  stageExplorationState = null,
  worldLocation,
}: CreateSaveSnapshotInput): PlayerSaveData => ({
  ...saveData,
  currentWorldLocation: cloneWorldLocation(worldLocation),
  stageExplorationStates: mergeStageExplorationState(saveData.stageExplorationStates, stageExplorationState),
});
