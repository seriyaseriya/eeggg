"use client";

import type { ReactNode } from "react";

export const GameViewport = ({ children }: { children: ReactNode }) => (
  <main className="flex min-h-screen items-center justify-center overflow-hidden bg-black">
    <div
      className="relative overflow-hidden bg-black"
      style={{
        width: "min(100vw, calc(100vh * 16 / 9))",
        height: "min(100vh, calc(100vw * 9 / 16))",
      }}
    >
      {children}
    </div>
  </main>
);
