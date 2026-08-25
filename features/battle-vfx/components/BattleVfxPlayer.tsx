"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { getBattleVfxDefinition } from "@/features/battle-vfx/data/battleVfxDefinitions";
import type { BattleVfxAnchorPoint, BattleVfxDefinition } from "@/features/battle-vfx/types";
import styles from "./BattleVfxPlayer.module.css";

type BattleVfxPlayerProps = {
  anchorPoint: BattleVfxAnchorPoint;
  className?: string;
  definition?: BattleVfxDefinition;
  playKey?: string | number;
  vfxId?: string | null;
  onComplete?: () => void;
};

export const preloadBattleVfxFrames = (definition: BattleVfxDefinition | undefined) => {
  if (typeof window === "undefined" || !definition) return;
  for (const frame of definition.frames) {
    const image = new window.Image();
    image.src = frame;
  }
};

export const BattleVfxPlayer = ({
  anchorPoint,
  className,
  definition: definitionProp,
  playKey = 0,
  vfxId,
  onComplete,
}: BattleVfxPlayerProps) => {
  const definition = definitionProp ?? getBattleVfxDefinition(vfxId);
  const frames = definition?.frames ?? [];
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    preloadBattleVfxFrames(definition);
  }, [definition]);

  useEffect(() => {
    if (!definition || frames.length < 1) {
      onComplete?.();
      return undefined;
    }

    let animationFrameId = 0;
    let completed = false;
    const startedAt = performance.now();
    const frameDurationMs = 1000 / definition.fps;

    const tick = (now: number) => {
      const elapsedFrames = Math.floor((now - startedAt) / frameDurationMs);
      if (definition.loop) {
        setFrameIndex(elapsedFrames % frames.length);
        animationFrameId = requestAnimationFrame(tick);
        return;
      }

      if (elapsedFrames >= frames.length) {
        setFrameIndex(frames.length - 1);
        if (!completed) {
          completed = true;
          onComplete?.();
        }
        return;
      }

      setFrameIndex(elapsedFrames);
      animationFrameId = requestAnimationFrame(tick);
    };

    animationFrameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrameId);
  }, [definition, frames.length, onComplete, playKey]);

  const currentFrame = frames[frameIndex];
  const style = useMemo(
    () =>
      ({
        "--battle-vfx-x": `${anchorPoint.x}px`,
        "--battle-vfx-y": `${anchorPoint.y}px`,
        "--battle-vfx-scale": String(definition?.scale ?? 1),
        "--battle-vfx-offset-x": `${definition?.offsetX ?? 0}px`,
        "--battle-vfx-offset-y": `${definition?.offsetY ?? 0}px`,
      }) as CSSProperties,
    [anchorPoint.x, anchorPoint.y, definition?.offsetX, definition?.offsetY, definition?.scale],
  );

  if (!definition || !currentFrame) return null;

  return (
    <div aria-hidden="true" className={`${styles.layer} ${className ?? ""}`}>
      <Image
        alt=""
        className={styles.frame}
        draggable={false}
        height={256}
        priority={false}
        src={currentFrame}
        style={style}
        unoptimized
        width={256}
      />
    </div>
  );
};
