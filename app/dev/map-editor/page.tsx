import { notFound } from "next/navigation";
import { Stage2DMapEditor } from "@/features/map-editor/components/Stage2DMapEditor";

export default function MapEditorPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Stage2DMapEditor />;
}
