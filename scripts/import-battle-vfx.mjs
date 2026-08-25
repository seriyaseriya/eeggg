import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = process.cwd();
const sourceRoot = "public/images/effects/battle";
const outputPath = "features/battle-vfx/data/generated/battleVfxRegistry.json";

const categories = new Set([
  "hit",
  "slash",
  "explosion",
  "fire",
  "water",
  "wind",
  "earth",
  "heal",
  "buff",
  "debuff",
  "barrier",
  "magic",
  "other",
]);

const naturalCompare = (left, right) =>
  left.localeCompare(right, undefined, {
    numeric: true,
    sensitivity: "base",
  });

const toVfxId = (relativePath) =>
  `vfx_${relativePath
    .toLowerCase()
    .replace(/\\/g, "/")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")}`;

const toLabel = (relativePath) =>
  relativePath
    .replace(/\\/g, "/")
    .split("/")
    .map((part) => part.replace(/[-_]+/g, " "))
    .join(" / ");

const getSourcePack = (relativePath) => relativePath.replace(/\\/g, "/").split("/")[0] ?? "unknown";

const classifyCategory = (relativePath) => {
  const name = relativePath.toLowerCase();
  if (name.includes("slash") || name.includes("cut")) return "slash";
  if (name.includes("explosion") || name.includes("kaboom") || name.includes("magma")) return "explosion";
  if (name.includes("fire")) return "fire";
  if (name.includes("water")) return "water";
  if (name.includes("wind")) return "wind";
  if (name.includes("earth")) return "earth";
  if (name.includes("heal") || name.includes("recovery") || name.includes("heart")) return "heal";
  if (name.includes("shield") || name.includes("barrier")) return "barrier";
  if (name.includes("buff") || name.includes("charged") || name.includes("power")) return "buff";
  if (name.includes("debuff") || name.includes("blood")) return "debuff";
  if (name.includes("magic") || name.includes("vortex") || name.includes("constellation") || name.includes("anima")) {
    return "magic";
  }
  if (name.includes("hit") || name.includes("impact") || name.includes("puff")) return "hit";
  return "other";
};

const getDefaultAnchor = (category) => {
  if (category === "heal" || category === "buff" || category === "barrier") return "user";
  if (category === "magic") return "screen";
  return "target";
};

const getDefaultScale = (category) => {
  if (category === "explosion" || category === "magic") return 1.25;
  if (category === "heal" || category === "buff" || category === "barrier") return 1.15;
  return 1.35;
};

const getPngFrames = (absoluteFolder) =>
  readdirSync(absoluteFolder)
    .filter((name) => name.toLowerCase().endsWith(".png"))
    .sort(naturalCompare)
    .map((name) => {
      const publicRelativePath = relative(join(root, "public"), join(absoluteFolder, name)).split(sep).join("/");
      return `/${publicRelativePath}`;
    });

const walkDirectories = (absoluteFolder, visitor) => {
  visitor(absoluteFolder);
  const entries = readdirSync(absoluteFolder, { withFileTypes: true }).sort((left, right) =>
    naturalCompare(left.name, right.name),
  );
  for (const entry of entries) {
    if (entry.isDirectory()) walkDirectories(join(absoluteFolder, entry.name), visitor);
  }
};

const absoluteSourceRoot = join(root, sourceRoot);
if (!statSync(absoluteSourceRoot, { throwIfNoEntry: false })?.isDirectory()) {
  throw new Error(`Battle VFX source root not found: ${sourceRoot}`);
}

const definitions = [];
const sourceCounts = {};
const categoryCounts = {};
let sourceFolderCount = 0;
let skippedFolderCount = 0;
let totalFrameCount = 0;

walkDirectories(absoluteSourceRoot, (absoluteFolder) => {
  sourceFolderCount += 1;
  const frames = getPngFrames(absoluteFolder);
  if (frames.length < 1) {
    skippedFolderCount += 1;
    return;
  }

  const relativePath = relative(absoluteSourceRoot, absoluteFolder).split(sep).join("/");
  if (relativePath.length < 1) {
    skippedFolderCount += 1;
    return;
  }

  const sourcePack = getSourcePack(relativePath);
  const category = classifyCategory(relativePath);
  if (!categories.has(category)) throw new Error(`Unknown Battle VFX category: ${category}`);

  sourceCounts[sourcePack] = (sourceCounts[sourcePack] ?? 0) + 1;
  categoryCounts[category] = (categoryCounts[category] ?? 0) + 1;
  totalFrameCount += frames.length;

  definitions.push({
    id: toVfxId(relativePath),
    sourcePack,
    label: toLabel(relativePath),
    frames,
    fps: 24,
    loop: false,
    defaultAnchor: getDefaultAnchor(category),
    category,
    scale: getDefaultScale(category),
  });
});

const registry = {
  notice: "AUTO-GENERATED - DO NOT EDIT. Run npm run import:battle-vfx.",
  sourceRoot,
  sourceFolderCount,
  registeredCount: definitions.length,
  skippedFolderCount,
  totalFrameCount,
  sourceCounts,
  categoryCounts,
  definitions,
};

writeFileSync(join(root, outputPath), `${JSON.stringify(registry, null, 2)}\n`, "utf8");
console.log(
  `Generated ${definitions.length} battle VFX definitions (${totalFrameCount} frames, ${skippedFolderCount} skipped folders) at ${outputPath}.`,
);
