import type {
  EvolutionRuleId,
  ExperienceTableId,
  FoodId,
  FoodInstanceId,
  GrowthCurveId,
  ModifierId,
  MoveId,
  RecipeId,
  SkillId,
} from "@/features/game/types/ids";

export type {
  ExperienceTableId,
  FoodId,
  FoodInstanceId,
  GrowthCurveId,
  ModifierId,
  SkillId,
} from "@/features/game/types/ids";

export type FoodSystem =
  | "bread"
  | "rice"
  | "noodle"
  | "meat"
  | "seafood"
  | "vegetable"
  | "dairy"
  | "egg"
  | "sweet"
  | "none";

export type FoodRank = "basic" | "popular" | "premium" | "golden";

export type FoodLayer =
  | "basicLower"
  | "basicMiddle"
  | "basicUpper"
  | "popularLowest"
  | "popularLower"
  | "popularMiddle"
  | "popularUpper"
  | "premiumLower"
  | "premiumMiddle"
  | "premiumUpper"
  | "goldenLower"
  | "goldenUpper";

export type FoodAttribute = "heat" | "cold" | "grass";

export type FoodStats = {
  hp: number;
  attack: number;
  defense: number;
  sp: number;
};

export type FoodMaxStats = FoodStats;

export type FoodLevelRewardLevel = 1 | 5 | 10 | 15 | 20 | 25 | 30;

export type FoodLevelReward =
  | {
      level: FoodLevelRewardLevel;
      kind: "move";
      moveId: MoveId;
      isExclusive: boolean;
    }
  | {
      level: FoodLevelRewardLevel;
      kind: "statBonus";
      /** Permanent stat bonus gained from level progression. */
      bonuses: Partial<FoodStats>;
    };

export type FoodAcquisitionMethod =
  | "levelEvolution"
  | "normalCooking"
  | "specialCooking"
  | "goldenCooking"
  | "heroOnly";

export type ExperienceTableDefinition = {
  id: ExperienceTableId;
  name: string;
  /** Cumulative experience for levels 1 through 30. */
  cumulativeExperienceByLevel: readonly number[];
};

export type GrowthCurveDefinition = {
  id: GrowthCurveId;
  name: string;
  /**
   * Cumulative normal-growth ratio from Lv1 through Lv30.
   * Lv1 should be 0 and Lv30 should be 1.
   */
  cumulativeRateByLevel: readonly number[];
};

export type FoodSystemBonusDefinition = {
  system: FoodSystem;
  statBonuses: FoodStats;
};

export type MiracleGenerationBonusDefinition = {
  minimumMiracleCookingCount: number;
  statBonuses: FoodStats;
};

export type FoodRankLayer =
  | {
      rank: "basic";
      layer: "basicLower" | "basicMiddle" | "basicUpper";
    }
  | {
      rank: "popular";
      layer: "popularLowest" | "popularLower" | "popularMiddle" | "popularUpper";
    }
  | {
      rank: "premium";
      layer: "premiumLower" | "premiumMiddle" | "premiumUpper";
    }
  | {
      rank: "golden";
      layer: "goldenLower" | "goldenUpper";
    };

export type FoodDefinitionBase = {
  id: FoodId;
  /** 1 or greater. This number is fixed once assigned. */
  encyclopediaNo: number;
  name: string;
  system: FoodSystem;
  /** Empty array means no food attribute. */
  attributes: FoodAttribute[];
  /** Normal level 1 stats. */
  baseStats: FoodStats;
  /** Absolute cap for an individual, including inheritance and cooking bonuses. */
  maxStats: FoodMaxStats;
  experienceTableId: ExperienceTableId;
  growthCurveId: GrowthCurveId;
  levelRewards: FoodLevelReward[];
  /** Number of exclusive move rewards among the seven level rewards. Move ownership itself has no cap. */
  exclusiveMoveCount: 1 | 2;
  evolutionRuleIds: EvolutionRuleId[];
  acquisitionMethods: FoodAcquisitionMethod[];
  recipeId?: RecipeId;
  encyclopediaText: string;
  spritePath: string;
};

export type FoodDefinition = FoodDefinitionBase & FoodRankLayer;

export type FoodMasterSkeleton = {
  id: FoodId;
  encyclopediaNo: number;
  name: string;
  system: FoodSystem;
  rank: FoodRank;
  layer: FoodLayer;
  baseStats: FoodStats;
  maxStats: FoodMaxStats;
  experienceTableId: ExperienceTableId;
  growthCurveId: GrowthCurveId;
  levelRewards: FoodLevelReward[];
  exclusiveMoveCount: 1 | 2;
  acquisitionMethods: FoodAcquisitionMethod[];
  recipeId?: RecipeId;
  spritePath: string;
};

export type HeroIdentity = {
  isHero: true;
  heroName: string;
  heroBonus: {
    multiplier?: Partial<Record<keyof FoodStats, number>>;
    flatBonus?: Partial<FoodStats>;
  };
};

export type NonHeroIdentity = {
  isHero?: false;
  heroName?: never;
  heroBonus?: never;
};

export type FoodInstance = {
  instanceId: FoodInstanceId;
  foodId: FoodId;
  /** Optional player-facing nickname. FoodDefinition.name remains the formal species name. */
  nickname?: string;
  /** 1 to 30. */
  level: number;
  experience: number;
  stats: FoodStats;
  /** Permanent bonuses earned by this individual through level rewards. */
  progressionStatBonuses: FoodStats;
  /** Permanent bonuses inherited from parents through miracle cooking. */
  inheritedStatBonuses: FoodStats;
  /** Permanent bonuses inherited from parent FoodSystems through miracle cooking. */
  foodSystemStatBonuses: FoodStats;
  knownMoveIds: MoveId[];
  knownBenefitIds: SkillId[];
  equippedSkillIds: SkillId[];
  modifierIds: ModifierId[];
  miracleCookingCount: number;
  parentInstanceIds: FoodInstanceId[];
  createdAt: string;
} & (HeroIdentity | NonHeroIdentity);

export type ModifierRarity = "common" | "rare" | "epic" | "legendary";

export type ModifierEffectType =
  | "none"
  | "heat-attack"
  | "cold-attack"
  | "legendary-animation";

export type ModifierEffect =
  | {
      kind: "flatStatBonus";
      stat: keyof FoodStats;
      amount: number;
    }
  | {
      kind: "statMultiplier";
      stat: keyof FoodStats | "all";
      multiplier: number;
    }
  | {
      kind: "turnRecovery";
      stat: "hp" | "sp";
      valueType: "flat" | "maxStatRatio";
      amount: number;
    }
  | {
      kind:
        | "experienceMultiplier"
        | "feMultiplier"
        | "bossDamageMultiplier"
        | "statusChanceMultiplier";
      multiplier: number;
    }
  | {
      kind: "addAttribute";
      attribute: FoodAttribute;
    };

export type ModifierDefinition = {
  id: ModifierId;
  displayName: string;
  name: string;
  description: string;
  rarity: ModifierRarity;
  statBonuses: FoodStats;
  effectType: ModifierEffectType;
  /** Relative weight used after the game has decided that a modifier is granted. */
  selectionWeight: number;
  placement: "prefix" | "suffix";
  effects: ModifierEffect[];
};

export type Food = FoodDefinition;
export type Modifier = ModifierDefinition;
