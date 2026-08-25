export const normalizeExplorationSpeedMultiplier = ({
  isFastForwarding,
  fastForwardMultiplier,
}: {
  isFastForwarding: boolean;
  fastForwardMultiplier: number;
}) => (isFastForwarding ? Math.max(1, fastForwardMultiplier) : 1);
