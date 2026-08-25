import { notFound } from "next/navigation";
import { VfxEditor } from "@/features/vfx-editor/components/VfxEditor";

export default function VfxEditorPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <VfxEditor />;
}
