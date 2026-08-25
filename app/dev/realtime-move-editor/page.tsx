import { notFound } from "next/navigation";
import { RealtimeMoveEditor } from "@/features/battle-realtime/components/RealtimeMoveEditor";

export default function RealtimeMoveEditorPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <RealtimeMoveEditor />;
}
