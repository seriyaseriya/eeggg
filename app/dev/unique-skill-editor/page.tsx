import { notFound } from "next/navigation";
import { UniqueSkillEditor } from "@/features/skills/components/UniqueSkillEditor";

export default function UniqueSkillEditorPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <UniqueSkillEditor />;
}
