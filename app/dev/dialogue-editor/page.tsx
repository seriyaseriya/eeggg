import { notFound } from "next/navigation";
import { DialogueEditor } from "@/features/dialogue-editor/components/DialogueEditor";

export default function DialogueEditorPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DialogueEditor />;
}
