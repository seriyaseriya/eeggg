import { notFound } from "next/navigation";
import { MoveEditor } from "@/features/move-editor/components/MoveEditor";

export default function MoveEditorPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <MoveEditor />;
}
