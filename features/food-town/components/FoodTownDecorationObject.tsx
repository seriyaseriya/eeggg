"use client";

import type { FoodTownDecorationDefinition } from "@/features/food-town/logic/foodTownEnvironmentDefinitions";

const trunkColor = "#6b4424";
const leafColor = "#4f8d55";
const darkLeafColor = "#376c3d";
const woodColor = "#8a5a2b";

const DecorationShadow = ({ scale = 1 }: { scale?: number }) => (
  <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
    <circleGeometry args={[0.55 * scale, 28]} />
    <meshBasicMaterial color="#2b1b10" opacity={0.14} transparent />
  </mesh>
);

const TreeObject = ({ decoration, large = false, fruit = false }: { decoration: FoodTownDecorationDefinition; large?: boolean; fruit?: boolean }) => {
  const scale = decoration.scale ?? 1;
  const trunkHeight = (large ? 1.65 : 1.15) * scale;
  const crownHeight = (large ? 2.2 : 1.55) * scale;
  const crownRadius = (large ? 1.05 : 0.78) * scale;

  return (
    <group>
      <DecorationShadow scale={1.25 * scale} />
      <mesh position={[0, trunkHeight / 2, 0]}>
        <cylinderGeometry args={[0.16 * scale, 0.22 * scale, trunkHeight, 8]} />
        <meshStandardMaterial color={trunkColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, trunkHeight + crownHeight / 2 - 0.15 * scale, 0]}>
        <coneGeometry args={[crownRadius, crownHeight, 10]} />
        <meshStandardMaterial color={fruit ? "#5f9d55" : large ? darkLeafColor : leafColor} roughness={0.9} />
      </mesh>
      {fruit ? (
        <>
          <mesh position={[-0.32 * scale, trunkHeight + 0.78 * scale, 0.38 * scale]}>
            <sphereGeometry args={[0.09 * scale, 10, 8]} />
            <meshStandardMaterial color="#d6523c" roughness={0.65} />
          </mesh>
          <mesh position={[0.28 * scale, trunkHeight + 1.02 * scale, 0.32 * scale]}>
            <sphereGeometry args={[0.085 * scale, 10, 8]} />
            <meshStandardMaterial color="#f0b64d" roughness={0.65} />
          </mesh>
        </>
      ) : null}
    </group>
  );
};

const BushObject = ({ scale = 1 }: { scale?: number }) => (
  <group>
    <DecorationShadow scale={0.85 * scale} />
    <mesh position={[-0.22 * scale, 0.28 * scale, 0]}>
      <sphereGeometry args={[0.34 * scale, 12, 8]} />
      <meshStandardMaterial color="#4f8d55" roughness={0.9} />
    </mesh>
    <mesh position={[0.18 * scale, 0.31 * scale, 0.05 * scale]}>
      <sphereGeometry args={[0.39 * scale, 12, 8]} />
      <meshStandardMaterial color="#6aa65d" roughness={0.9} />
    </mesh>
  </group>
);

const FlowerObject = ({ color = "#f39ac0", scale = 1 }: { color?: string; scale?: number }) => (
  <group>
    <mesh position={[0, 0.18 * scale, 0]}>
      <cylinderGeometry args={[0.025 * scale, 0.025 * scale, 0.35 * scale, 6]} />
      <meshStandardMaterial color="#4f8d55" roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.38 * scale, 0]}>
      <sphereGeometry args={[0.12 * scale, 10, 8]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  </group>
);

const GrassObject = ({ scale = 1 }: { scale?: number }) => (
  <group>
    {[-0.18, 0, 0.18].map((x, index) => (
      <mesh key={x} position={[x * scale, 0.16 * scale, 0]} rotation={[0, 0, (index - 1) * 0.28]}>
        <coneGeometry args={[0.08 * scale, 0.34 * scale, 5]} />
        <meshStandardMaterial color={index === 1 ? "#6aa65d" : "#4f8d55"} roughness={0.9} />
      </mesh>
    ))}
  </group>
);

const HerbBedObject = ({ scale = 1 }: { scale?: number }) => (
  <group>
    <mesh position={[0, 0.08 * scale, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1.7 * scale, 0.95 * scale]} />
      <meshStandardMaterial color="#6b4424" roughness={0.95} />
    </mesh>
    {[-0.52, 0, 0.52].map((x) => (
      <mesh key={x} position={[x * scale, 0.16 * scale, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.22 * scale, 12]} />
        <meshStandardMaterial color="#5f9d55" roughness={0.9} />
      </mesh>
    ))}
  </group>
);

const CrateObject = ({ scale = 1 }: { scale?: number }) => (
  <group>
    <DecorationShadow scale={0.7 * scale} />
    <mesh position={[0, 0.28 * scale, 0]}>
      <boxGeometry args={[0.72 * scale, 0.56 * scale, 0.62 * scale]} />
      <meshStandardMaterial color="#9b6532" roughness={0.82} />
    </mesh>
  </group>
);

const BarrelObject = ({ scale = 1 }: { scale?: number }) => (
  <group>
    <DecorationShadow scale={0.72 * scale} />
    <mesh position={[0, 0.42 * scale, 0]}>
      <cylinderGeometry args={[0.32 * scale, 0.36 * scale, 0.82 * scale, 14]} />
      <meshStandardMaterial color="#8a5a2b" roughness={0.82} />
    </mesh>
  </group>
);

const BenchObject = ({ scale = 1 }: { scale?: number }) => (
  <group>
    <DecorationShadow scale={1.1 * scale} />
    <mesh position={[0, 0.36 * scale, 0]}>
      <boxGeometry args={[1.35 * scale, 0.16 * scale, 0.42 * scale]} />
      <meshStandardMaterial color="#9a6435" roughness={0.8} />
    </mesh>
    {[-0.45, 0.45].map((x) => (
      <mesh key={x} position={[x * scale, 0.18 * scale, 0]}>
        <boxGeometry args={[0.12 * scale, 0.36 * scale, 0.34 * scale]} />
        <meshStandardMaterial color="#6b4424" roughness={0.85} />
      </mesh>
    ))}
  </group>
);

const StreetLampObject = ({ scale = 1 }: { scale?: number }) => (
  <group>
    <DecorationShadow scale={0.55 * scale} />
    <mesh position={[0, 0.72 * scale, 0]}>
      <cylinderGeometry args={[0.055 * scale, 0.075 * scale, 1.45 * scale, 8]} />
      <meshStandardMaterial color="#6b4424" roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.52 * scale, 0]}>
      <sphereGeometry args={[0.18 * scale, 12, 8]} />
      <meshStandardMaterial color="#ffd77d" emissive="#e7a947" emissiveIntensity={0.25} roughness={0.55} />
    </mesh>
  </group>
);

const SignObject = ({ scale = 1 }: { scale?: number }) => (
  <group>
    <DecorationShadow scale={0.65 * scale} />
    <mesh position={[0, 0.46 * scale, 0]}>
      <cylinderGeometry args={[0.06 * scale, 0.07 * scale, 0.92 * scale, 6]} />
      <meshStandardMaterial color="#6b4424" roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.98 * scale, 0]}>
      <boxGeometry args={[0.95 * scale, 0.42 * scale, 0.08 * scale]} />
      <meshStandardMaterial color="#b98242" roughness={0.82} />
    </mesh>
  </group>
);

const FenceObject = ({ scale = 1 }: { scale?: number }) => (
  <group>
    {[-0.52, 0.52].map((x) => (
      <mesh key={x} position={[x * scale, 0.34 * scale, 0]}>
        <boxGeometry args={[0.12 * scale, 0.68 * scale, 0.12 * scale]} />
        <meshStandardMaterial color={woodColor} roughness={0.85} />
      </mesh>
    ))}
    <mesh position={[0, 0.45 * scale, 0]}>
      <boxGeometry args={[1.25 * scale, 0.12 * scale, 0.12 * scale]} />
      <meshStandardMaterial color={woodColor} roughness={0.85} />
    </mesh>
  </group>
);

const GateObject = ({ scale = 1 }: { scale?: number }) => (
  <group>
    <mesh position={[0, 0.7 * scale, 0]}>
      <boxGeometry args={[0.18 * scale, 1.4 * scale, 0.18 * scale]} />
      <meshStandardMaterial color="#7a4d28" roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.45 * scale, 0]}>
      <boxGeometry args={[0.52 * scale, 0.16 * scale, 0.18 * scale]} />
      <meshStandardMaterial color="#9b6532" roughness={0.8} />
    </mesh>
  </group>
);

const ClockTowerObject = ({ scale = 1 }: { scale?: number }) => (
  <group>
    <DecorationShadow scale={0.95 * scale} />
    <mesh position={[0, 0.9 * scale, 0]}>
      <boxGeometry args={[0.62 * scale, 1.8 * scale, 0.62 * scale]} />
      <meshStandardMaterial color="#a66c39" roughness={0.82} />
    </mesh>
    <mesh position={[0, 1.95 * scale, 0]}>
      <cylinderGeometry args={[0.38 * scale, 0.38 * scale, 0.12 * scale, 24]} />
      <meshStandardMaterial color="#fff4d4" roughness={0.7} />
    </mesh>
    <mesh position={[0, 2.28 * scale, 0]}>
      <coneGeometry args={[0.55 * scale, 0.55 * scale, 4]} />
      <meshStandardMaterial color="#7d3f2b" roughness={0.8} />
    </mesh>
  </group>
);

const SteamObject = ({ scale = 1 }: { scale?: number }) => (
  <group>
    <mesh position={[0, 0.15 * scale, 0]}>
      <sphereGeometry args={[0.22 * scale, 12, 8]} />
      <meshBasicMaterial color="#fff9e6" opacity={0.34} transparent />
    </mesh>
    <mesh position={[0.15 * scale, 0.42 * scale, 0]}>
      <sphereGeometry args={[0.16 * scale, 12, 8]} />
      <meshBasicMaterial color="#fff9e6" opacity={0.24} transparent />
    </mesh>
  </group>
);

export const FoodTownDecorationObject = ({ decoration }: { decoration: FoodTownDecorationDefinition }) => {
  const scale = decoration.scale ?? 1;

  return (
    <group position={decoration.position} rotation={[0, decoration.rotationY ?? 0, 0]}>
      {decoration.kind === "large-tree" ? <TreeObject decoration={decoration} large /> : null}
      {decoration.kind === "tree" ? <TreeObject decoration={decoration} /> : null}
      {decoration.kind === "fruit-tree" ? <TreeObject decoration={decoration} fruit /> : null}
      {decoration.kind === "bush" ? <BushObject scale={scale} /> : null}
      {decoration.kind === "grass" ? <GrassObject scale={scale} /> : null}
      {decoration.kind === "flower" ? <FlowerObject color={decoration.color} scale={scale} /> : null}
      {decoration.kind === "herb-bed" ? <HerbBedObject scale={scale} /> : null}
      {decoration.kind === "crate" ? <CrateObject scale={scale} /> : null}
      {decoration.kind === "barrel" ? <BarrelObject scale={scale} /> : null}
      {decoration.kind === "bench" ? <BenchObject scale={scale} /> : null}
      {decoration.kind === "street-lamp" ? <StreetLampObject scale={scale} /> : null}
      {decoration.kind === "sign" ? <SignObject scale={scale} /> : null}
      {decoration.kind === "fence" ? <FenceObject scale={scale} /> : null}
      {decoration.kind === "gate" ? <GateObject scale={scale} /> : null}
      {decoration.kind === "clock-tower" ? <ClockTowerObject scale={scale} /> : null}
      {decoration.kind === "steam" ? <SteamObject scale={scale} /> : null}
    </group>
  );
};
