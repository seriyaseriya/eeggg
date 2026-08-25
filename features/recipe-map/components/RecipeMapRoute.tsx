import type { RecipeMapRouteViewModel } from "@/features/recipe-map/logic/recipeMapTypes";

const getRouteClassName = (route: RecipeMapRouteViewModel) => {
  if (route.state === "locked") return "stroke-[#bda785]/35";
  if (route.routeType === "side") return "stroke-[#c78391]/75";
  return "stroke-[#704327]";
};

export const RecipeMapRoute = ({ route }: { route: RecipeMapRouteViewModel }) => {
  const midX = (route.from.xPercent + route.to.xPercent) / 2;
  const midY = (route.from.yPercent + route.to.yPercent) / 2;
  const bend = route.routeType === "side" ? -8 : 5;
  const path = `M ${route.from.xPercent} ${route.from.yPercent} Q ${midX} ${midY + bend} ${route.to.xPercent} ${route.to.yPercent}`;

  return (
    <path
      d={path}
      className={`${getRouteClassName(route)} fill-none`}
      strokeDasharray={route.state === "locked" ? "2.5 3.5" : route.routeType === "side" ? "4 4" : undefined}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={route.state === "locked" ? 1.2 : 1.9}
    />
  );
};
