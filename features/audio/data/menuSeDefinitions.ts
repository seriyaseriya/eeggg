export type MenuSeId = "menu-open" | "menu-page" | "menu-close";

export type MenuSeDefinition = {
  id: MenuSeId;
  src: string;
  volume: number;
};

const menuSeDefinitions = [
  { id: "menu-open", src: "/audio/se/menu/open.mp3", volume: 0.72 },
  { id: "menu-page", src: "/audio/se/menu/page.mp3", volume: 0.62 },
  { id: "menu-close", src: "/audio/se/menu/close.mp3", volume: 0.68 },
] as const satisfies readonly MenuSeDefinition[];

export const getMenuSeDefinition = (id: MenuSeId): MenuSeDefinition | undefined =>
  menuSeDefinitions.find((definition) => definition.id === id);
