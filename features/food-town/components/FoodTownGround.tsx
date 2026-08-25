"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import { MeshBasicMaterial, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from "three";
import { FOOD_TOWN_GROUND_DEFINITION, type FoodTownGroundTextureDefinition } from "@/features/food-town/logic/foodTownGroundDefinitions";

const textureCache = new Map<string, Texture>();

type GroundTextureState =
  | {
      status: "loading" | "error";
      texture: null;
      imageSize: null;
    }
  | {
      status: "loaded";
      texture: Texture;
      imageSize: readonly [number, number];
    };

const getTextureImageSize = (texture: Texture): readonly [number, number] => {
  const image = texture.image as { width?: number; height?: number } | undefined;
  return [image?.width ?? 0, image?.height ?? 0] as const;
};

const useOptionalGroundTexture = (definition: FoodTownGroundTextureDefinition) => {
  const invalidate = useThree((state) => state.invalidate);
  const [textureState, setTextureState] = useState<GroundTextureState>(() => {
    const cachedTexture = textureCache.get(definition.texturePath);
    return cachedTexture
      ? { status: "loaded", texture: cachedTexture, imageSize: getTextureImageSize(cachedTexture) }
      : { status: "loading", texture: null, imageSize: null };
  });
  const loader = useMemo(() => new TextureLoader(), []);

  useEffect(() => {
    const cached = textureCache.get(definition.texturePath);
    if (cached) return undefined;

    let isMounted = true;
    loader.load(
      definition.texturePath,
      (nextTexture) => {
        if (!nextTexture.image) {
          if (isMounted) setTextureState({ status: "error", texture: null, imageSize: null });
          invalidate();
          return;
        }

        nextTexture.colorSpace = SRGBColorSpace;
        nextTexture.wrapS = RepeatWrapping;
        nextTexture.wrapT = RepeatWrapping;
        nextTexture.repeat.set(definition.repeat[0], definition.repeat[1]);
        nextTexture.needsUpdate = true;
        textureCache.set(definition.texturePath, nextTexture);
        if (isMounted) setTextureState({ status: "loaded", texture: nextTexture, imageSize: getTextureImageSize(nextTexture) });
        invalidate();
      },
      undefined,
      () => {
        if (isMounted) setTextureState({ status: "error", texture: null, imageSize: null });
        invalidate();
      },
    );

    return () => {
      isMounted = false;
    };
  }, [definition, invalidate, loader]);

  return textureState;
};

const GroundMaterial = ({ definition }: { definition: FoodTownGroundTextureDefinition }) => {
  const invalidate = useThree((state) => state.invalidate);
  const materialRef = useRef<MeshBasicMaterial>(null);
  const textureState = useOptionalGroundTexture(definition);
  const texture = textureState.status === "loaded" ? textureState.texture : null;

  useEffect(() => {
    const material = materialRef.current;
    if (!material) return;

    material.map = texture;
    material.color.set(texture ? "#ffffff" : definition.fallbackColor);
    material.needsUpdate = true;
    invalidate();
  }, [definition.fallbackColor, invalidate, texture]);

  return (
    <meshBasicMaterial
      key={texture ? `${definition.texturePath}:texture` : `${definition.texturePath}:fallback`}
      ref={materialRef}
      color={texture ? "#ffffff" : definition.fallbackColor}
      map={texture ?? undefined}
      toneMapped={false}
    />
  );
};

export const FoodTownGround = () => {
  const { edgeRing, entranceBlend, outsideGrass, townSand } = FOOD_TOWN_GROUND_DEFINITION;

  return (
    <group>
      <mesh position={[0, outsideGrass.positionY, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[outsideGrass.size[0], outsideGrass.size[1]]} />
        <GroundMaterial definition={outsideGrass} />
      </mesh>

      <mesh position={entranceBlend.position} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[entranceBlend.width, entranceBlend.length]} />
        <meshStandardMaterial color={entranceBlend.color} roughness={0.96} />
      </mesh>

      <mesh position={[0, townSand.positionY, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[townSand.radius, 128]} />
        <GroundMaterial definition={townSand} />
      </mesh>

      <mesh position={[0, edgeRing.positionY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[edgeRing.innerRadius, edgeRing.outerRadius, 128]} />
        <meshStandardMaterial color={edgeRing.color} roughness={0.95} />
      </mesh>
    </group>
  );
};
