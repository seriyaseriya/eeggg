import generatedMoveVfxAssignments from "@/features/battle-vfx/data/generated/moveVfxAssignments.json";
import type { MoveDefinition, MoveVisualEffectBinding } from "@/features/battle/types";
import type { MoveId } from "@/features/game/types/ids";

export type MoveVfxAssignmentRegistry = {
  notice: string;
  totalMoveCount: number;
  assignedCount: number;
  unassignedCount: number;
  multipleBindingsCount: number;
  common: {
    total: number;
    assigned: number;
    unassigned: number;
    multipleBindings: number;
  };
  unique: {
    total: number;
    assigned: number;
    unassigned: number;
    multipleBindings: number;
  };
  assignments: Record<MoveId, MoveVisualEffectBinding[]>;
};

export const moveVfxAssignmentRegistry = generatedMoveVfxAssignments as unknown as MoveVfxAssignmentRegistry;

export const moveVfxAssignments = moveVfxAssignmentRegistry.assignments;

export const applyBaseMoveVfxAssignments = (moves: readonly MoveDefinition[]) =>
  moves.map((move) => {
    const bindings = moveVfxAssignments[move.id];
    if (bindings === undefined) return move;
    return {
      ...move,
      visualEffects: bindings.map((binding) => ({ ...binding })),
    } satisfies MoveDefinition;
  });
