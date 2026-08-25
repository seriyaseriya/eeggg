export const PLAYER_WALK_ANIMATION = {
  phasePerSecond: 11,
  bounceUnits: 0.08,
  tiltRadians: 0.055,
  stretch: 0.025,
  idleBobUnits: 0.01,
  shadowBounceScale: 0.22,
} as const;

export const PLAYER_WALK_ANIMATION_DURATION_SECONDS =
  (Math.PI * 2) / PLAYER_WALK_ANIMATION.phasePerSecond;
