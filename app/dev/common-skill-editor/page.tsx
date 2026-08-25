import { notFound } from "next/navigation";
import { CommonSkillEditor } from "@/features/skills/components/CommonSkillEditor";

export default function CommonSkillEditorPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <CommonSkillEditor />;
}
