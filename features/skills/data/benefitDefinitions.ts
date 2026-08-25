import type { PassiveBenefitSkillDefinition } from "@/features/skills/types";
import { skillId } from "@/features/game/types/ids";

export const benefitDefinitions = [
  {
    id: skillId("benefit_lab_attack_20"),
    skillKind: "benefit",
    name: "攻撃力 +20%",
    description: "Realtime Lab用: 自身の攻撃力を20%上げる。",
    effects: [
      {
        type: "status",
        target: "self",
        effectKind: "attackModifier",
        value: { valueType: "ratio", value: 0.2 },
      },
    ],
  },
  {
    id: skillId("benefit_lab_defense_20"),
    skillKind: "benefit",
    name: "防御力 +20%",
    description: "Realtime Lab用: 自身の防御力を20%上げる。",
    effects: [
      {
        type: "status",
        target: "self",
        effectKind: "defenseModifier",
        value: { valueType: "ratio", value: 0.2 },
      },
    ],
  },
  {
    id: skillId("benefit_lab_normal_ct_minus_02"),
    skillKind: "benefit",
    name: "通常攻撃CT -0.2s",
    description: "Realtime Lab用: 自身の通常攻撃Cooldownを0.2秒短縮する。",
    effects: [
      {
        type: "status",
        target: "self",
        effectKind: "normalAttackCooldownModifier",
        value: { valueType: "flat", value: -0.2 },
      },
    ],
  },
  {
    id: skillId("benefit_lab_move_ct_minus_05"),
    skillKind: "benefit",
    name: "技CT -0.5s",
    description: "Realtime Lab用: 自身の技Cooldownを0.5秒短縮する。",
    effects: [
      {
        type: "status",
        target: "self",
        effectKind: "moveCooldownModifier",
        value: { valueType: "flat", value: -0.5 },
      },
    ],
  },
  {
    id: skillId("benefit_lab_sp_cost_minus_2"),
    skillKind: "benefit",
    name: "SP消費 -2",
    description: "Realtime Lab用: 自身の技SP消費を2下げる。",
    effects: [
      {
        type: "status",
        target: "self",
        effectKind: "spCostModifier",
        value: { valueType: "flat", value: -2 },
      },
    ],
  },
  {
    id: skillId("benefit_lab_all_allies_attack_10"),
    skillKind: "benefit",
    name: "味方全員 攻撃力 +10%",
    description: "Realtime Lab用: 味方全員の攻撃力を10%上げる。",
    effects: [
      {
        type: "status",
        target: "allAllies",
        effectKind: "attackModifier",
        value: { valueType: "ratio", value: 0.1 },
      },
    ],
  },
] satisfies PassiveBenefitSkillDefinition[];

export const benefitDefinitionsById = new Map(
  benefitDefinitions.map((benefit) => [benefit.id, benefit]),
);
