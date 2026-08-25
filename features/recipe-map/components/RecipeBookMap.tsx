"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RECIPE_MAP_DEFINITION } from "@/features/recipe-map/data/recipeMapDefinitions";
import { RecipeMapControls } from "@/features/recipe-map/components/RecipeMapControls";
import { RecipeMapNode } from "@/features/recipe-map/components/RecipeMapNode";
import { RecipeMapNodeDetails } from "@/features/recipe-map/components/RecipeMapNodeDetails";
import { RecipeMapRoute } from "@/features/recipe-map/components/RecipeMapRoute";
import {
  findNextRecipeMapNodeByDirection,
  startRecipeMapTravel,
  type RecipeMapDirection,
} from "@/features/recipe-map/logic/recipeMapNavigation";
import type {
  RecipeMapNodeId,
  RecipeMapProgressSnapshot,
  RecipeMapTravelRequest,
} from "@/features/recipe-map/logic/recipeMapTypes";
import { createRecipeMapViewModel } from "@/features/recipe-map/logic/recipeMapViewModel";

const isKeyboardInputTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);

const keyDirections: Record<string, RecipeMapDirection> = {
  arrowup: "up",
  w: "up",
  arrowdown: "down",
  s: "down",
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
};

const isConfirmKey = (key: string) => key === "Enter" || key === " " || key === "Spacebar";

export const RecipeBookMap = ({
  isInteractionLocked,
  onBack,
  onStartTravel,
  progress,
}: {
  isInteractionLocked: boolean;
  onBack: () => void;
  onStartTravel: (request: RecipeMapTravelRequest) => void;
  progress: RecipeMapProgressSnapshot;
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<RecipeMapNodeId>(progress.currentNodeId);
  const [isDeparting, setIsDeparting] = useState(false);
  const wasGamepadConfirmPressedRef = useRef(false);
  const gamepadDirectionLatchRef = useRef<RecipeMapDirection | null>(null);
  const viewModel = useMemo(
    () => createRecipeMapViewModel({ definition: RECIPE_MAP_DEFINITION, progress, selectedNodeId }),
    [progress, selectedNodeId],
  );
  const selectableNodeIds = useMemo(
    () => viewModel.nodes.filter((node) => node.isSelectable).map((node) => node.id),
    [viewModel.nodes],
  );
  const isLocked = isInteractionLocked || isDeparting;

  const departSelectedNode = useCallback(() => {
    if (isLocked) return;
    const request = startRecipeMapTravel({
      definition: RECIPE_MAP_DEFINITION,
      fromNodeId: progress.currentNodeId,
      progress,
      destinationNodeId: viewModel.selectedNode.id,
    });
    if (!request) return;

    setIsDeparting(true);
    window.setTimeout(() => {
      onStartTravel(request);
    }, 420);
  }, [isLocked, onStartTravel, progress, viewModel.selectedNode.id]);

  const moveSelection = useCallback(
    (direction: RecipeMapDirection) => {
      if (isLocked) return;
      setSelectedNodeId((current) =>
        findNextRecipeMapNodeByDirection({
          definition: RECIPE_MAP_DEFINITION,
          direction,
          fromNodeId: current,
          selectableNodeIds,
        }),
      );
    },
    [isLocked, selectableNodeIds],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isKeyboardInputTarget(event.target)) return;
      const normalizedKey = event.key.toLowerCase();
      const direction = keyDirections[normalizedKey];

      if (direction) {
        event.preventDefault();
        moveSelection(direction);
        return;
      }

      if (isConfirmKey(event.key)) {
        event.preventDefault();
        departSelectedNode();
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        if (!isLocked) onBack();
      }
    };

    window.addEventListener("keydown", handleKeyDown, { passive: false });
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [departSelectedNode, isLocked, moveSelection, onBack]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (isLocked) return;
      const gamepad = navigator.getGamepads().find((candidate) => candidate !== null);
      if (!gamepad) return;

      const xAxis = gamepad.axes[0] ?? 0;
      const yAxis = gamepad.axes[1] ?? 0;
      const direction =
        Math.abs(xAxis) > 0.55 || Math.abs(yAxis) > 0.55
          ? Math.abs(xAxis) > Math.abs(yAxis)
            ? xAxis > 0
              ? "right"
              : "left"
            : yAxis > 0
              ? "down"
              : "up"
          : null;
      if (direction && gamepadDirectionLatchRef.current !== direction) moveSelection(direction);
      gamepadDirectionLatchRef.current = direction;

      const isConfirmPressed = gamepad.buttons.some((button) => button.pressed);
      if (isConfirmPressed && !wasGamepadConfirmPressedRef.current) departSelectedNode();
      wasGamepadConfirmPressedRef.current = isConfirmPressed;
    }, 150);

    return () => window.clearInterval(intervalId);
  }, [departSelectedNode, isLocked, moveSelection]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#3b2414] text-[#3b2414]">
      <style>{`
        @keyframes recipe-map-marker {
          0%, 100% { transform: translateY(0) rotate(-2deg); }
          50% { transform: translateY(-0.4rem) rotate(3deg); }
        }
        @keyframes recipe-map-depart {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_22%,#8b5b36_0,#5b351e_32%,#2a1a10_100%)]" />
      <div className="absolute left-[7%] top-[8%] h-[84%] w-[86%] rounded-[2.4rem] border-[7px] border-[#6b4424] bg-[#ead39c] shadow-[0_1.2rem_0_rgba(44,25,12,0.45),inset_0_0_2rem_rgba(107,68,36,0.18)]">
        <div className="absolute left-1/2 top-0 h-full w-[2.2%] -translate-x-1/2 bg-[linear-gradient(90deg,rgba(89,52,28,0.18),rgba(255,248,222,0.55),rgba(89,52,28,0.18))]" />
        <div className="absolute inset-[3%] rounded-[1.8rem] border-[3px] border-[#bc9560]/65 bg-[#fff1c8] shadow-inner" />
        <div className="absolute left-[6%] top-[5%] z-20 rounded-full border-2 border-[#8b5527] bg-[#f3cf82] px-4 py-2 text-xs font-black">
          第{viewModel.chapter}章 旅のレシピ
        </div>
        <svg className="absolute inset-[5%] z-0 h-[90%] w-[90%]" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {viewModel.routes.map((route) => (
            <RecipeMapRoute key={route.id} route={route} />
          ))}
        </svg>
        {viewModel.nodes.map((node) => (
          <RecipeMapNode
            key={node.id}
            isSelected={viewModel.selectedNode.id === node.id}
            node={node}
            onSelect={setSelectedNodeId}
          />
        ))}
        <RecipeMapNodeDetails node={viewModel.selectedNode} />
        <RecipeMapControls
          isTravelable={viewModel.selectedNode.isTravelable && !isLocked}
          onBack={onBack}
          onDepart={departSelectedNode}
        />
      </div>
      {isDeparting ? (
        <div className="absolute inset-0 z-50 grid animate-[recipe-map-depart_420ms_ease-out_forwards] place-items-center bg-[#2a1a10]/80 text-[#fff4d4]">
          <p className="rounded-[1.5rem] border-[4px] border-[#fff4d4] bg-[#6b4424] px-8 py-5 text-xl font-black shadow-[0_0.6rem_0_rgba(0,0,0,0.35)]">
            料理本のページをめくっています……
          </p>
        </div>
      ) : null}
    </div>
  );
};
