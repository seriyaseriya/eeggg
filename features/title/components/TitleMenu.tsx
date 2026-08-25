"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export type TitleMenuAction = "new-game" | "continue" | "delete-save" | "options";

export type TitleMenuItem = {
  action: TitleMenuAction;
  label: string;
  description: string;
  disabled?: boolean;
};

export type TitleMenuProps = {
  isActive: boolean;
  items: readonly TitleMenuItem[];
  onCancel?: () => void;
  onCursorMove?: () => void;
  onSelect: (action: TitleMenuAction) => void;
};

const findNextEnabledIndex = (
  items: readonly TitleMenuItem[],
  currentIndex: number,
  direction: 1 | -1,
) => {
  if (items.every((item) => item.disabled)) return currentIndex;

  let nextIndex = currentIndex;
  for (let step = 0; step < items.length; step += 1) {
    nextIndex = (nextIndex + direction + items.length) % items.length;
    if (!items[nextIndex].disabled) return nextIndex;
  }

  return currentIndex;
};

export const TitleMenu = ({
  isActive,
  items,
  onCancel,
  onCursorMove,
  onSelect,
}: TitleMenuProps) => {
  const firstEnabledIndex = useMemo(
    () => Math.max(0, items.findIndex((item) => !item.disabled)),
    [items],
  );
  const [cursorIndex, setCursorIndex] = useState(firstEnabledIndex);
  const gamepadInputLockRef = useRef(false);
  const activeCursorIndex = !items[cursorIndex] || items[cursorIndex].disabled ? firstEnabledIndex : cursorIndex;

  const moveCursor = (direction: 1 | -1) => {
    setCursorIndex((current) => findNextEnabledIndex(items, current, direction));
    onCursorMove?.();
  };

  const selectCurrent = () => {
    const item = items[activeCursorIndex];
    if (!item || item.disabled) return;
    onSelect(item.action);
  };

  useEffect(() => {
    if (!isActive) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;

      if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") {
        event.preventDefault();
        moveCursor(-1);
        return;
      }

      if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") {
        event.preventDefault();
        moveCursor(1);
        return;
      }

      if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
        event.preventDefault();
        selectCurrent();
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        onCancel?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  useEffect(() => {
    if (!isActive) return undefined;

    const intervalId = window.setInterval(() => {
      const gamepad = navigator.getGamepads().find((candidate) => candidate !== null);
      if (!gamepad) {
        gamepadInputLockRef.current = false;
        return;
      }

      const isPressed =
        (gamepad.axes[1] ?? 0) < -0.55 ||
        (gamepad.axes[1] ?? 0) > 0.55 ||
        gamepad.buttons[12]?.pressed === true ||
        gamepad.buttons[13]?.pressed === true ||
        gamepad.buttons[0]?.pressed === true ||
        gamepad.buttons[1]?.pressed === true;

      if (!isPressed) {
        gamepadInputLockRef.current = false;
        return;
      }
      if (gamepadInputLockRef.current) return;
      gamepadInputLockRef.current = true;

      if ((gamepad.axes[1] ?? 0) < -0.55 || gamepad.buttons[12]?.pressed === true) {
        moveCursor(-1);
        return;
      }
      if ((gamepad.axes[1] ?? 0) > 0.55 || gamepad.buttons[13]?.pressed === true) {
        moveCursor(1);
        return;
      }
      if (gamepad.buttons[0]?.pressed === true) {
        selectCurrent();
        return;
      }
      if (gamepad.buttons[1]?.pressed === true) {
        onCancel?.();
      }
    }, 120);

    return () => window.clearInterval(intervalId);
  });

  return (
    <nav aria-label="タイトルメニュー" className="grid gap-3">
      {items.map((item, index) => {
        const isSelected = isActive && activeCursorIndex === index;
        return (
          <button
            key={item.action}
            type="button"
            disabled={item.disabled}
            onClick={() => {
              if (item.disabled) return;
              setCursorIndex(index);
              onSelect(item.action);
            }}
            onMouseEnter={() => {
              if (item.disabled) return;
              setCursorIndex(index);
              onCursorMove?.();
            }}
            className={[
              "group min-h-14 rounded-[18px] border-[3px] px-5 text-left shadow-[0_6px_0_rgba(85,48,22,0.8)] transition duration-150",
              item.disabled
                ? "border-[#9a8367] bg-[#bba98e] text-[#6b6255] opacity-70"
                : "border-[#623716] bg-[#a96327] text-[#fff4d4] hover:bg-[#bd7330]",
              isSelected ? "scale-[1.035] brightness-110" : "scale-100",
            ].join(" ")}
          >
            <span className="flex items-center justify-between gap-4">
              <span className="text-xl font-black">{item.label}</span>
              <span className={isSelected ? "text-lg" : "text-sm"}>{isSelected ? "▶" : ""}</span>
            </span>
            <span className="mt-1 block text-xs font-bold opacity-80">{item.description}</span>
          </button>
        );
      })}
    </nav>
  );
};
