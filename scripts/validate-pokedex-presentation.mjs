import fs from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const read = (file) => fs.readFileSync(path.join(repoRoot, file), "utf8");
const page = read("features/encyclopedia/components/EncyclopediaPage.tsx");
const vm = read("features/encyclopedia/logic/createEncyclopediaViewModel.ts");

const checks = [
  [page.includes("PAGE_SIZE = 15"), "Pokedex should use 15 entries per page."],
  [page.includes("grid-cols-5") && page.includes("grid-rows-3"), "Pokedex should render a 3x5 grid."],
  [page.includes("brightness-0 opacity-45"), "Locked foods should use silhouette rendering."],
  [page.includes("PageUp") && page.includes("PageDown") && page.includes("onPreviousPage") && page.includes("onNextPage"), "Pokedex should support pagination controls."],
  [page.includes("DetailModal") && page.includes("onCloseDetail"), "Pokedex detail should be an overlay modal."],
  [vm.includes("resolveFoodPortrait") && vm.includes("portraitSrc") && !vm.includes("spritePath:"), "Pokedex VM should use the portrait resolver."],
];

const failed = checks.filter(([condition]) => !condition);
if (failed.length > 0) {
  console.error("Pokedex presentation validation failed:");
  for (const [, message] of failed) console.error(`- ${message}`);
  process.exit(1);
}

console.log("Pokedex presentation validation passed.");
