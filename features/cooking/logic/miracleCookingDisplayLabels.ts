import type { MiracleCookingKind } from "@/features/cooking/types";

const miracleCookingKindLabels = {
  normal: "通常配合",
  special: "特殊配合",
  "golden-lower": "黄金配合",
  "golden-egg": "主人公覚醒",
  "king-of-food": "王の配合",
  human: "最後の秘法",
} as const satisfies Record<MiracleCookingKind, string>;

export const getMiracleCookingKindLabel = (kind: MiracleCookingKind): string =>
  miracleCookingKindLabels[kind];

export const isSpecialMiracleCookingKind = (kind: MiracleCookingKind): boolean =>
  kind !== "normal";
