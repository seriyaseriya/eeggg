import type { DungeonEnemySymbolDefinition } from "@/features/dungeon/logic/dungeonDefinition";
import { WorldIllustrationObject } from "@/features/world/components/WorldIllustrationObject";

export const DungeonEnemySymbol = ({ symbol }: { symbol: DungeonEnemySymbolDefinition }) => {
  const width = symbol.width ?? 1.15;
  const height = symbol.height ?? 1.25;

  if (symbol.texturePath) {
    return (
      <WorldIllustrationObject
        height={height}
        position={symbol.position}
        texturePath={symbol.texturePath}
        width={width}
      />
    );
  }

  return (
    <group position={symbol.position}>
      <mesh position={[0, height / 2, 0]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color="#7d3154" transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[symbol.radius, 24]} />
        <meshBasicMaterial color="#7d3154" transparent opacity={0.18} />
      </mesh>
    </group>
  );
};
