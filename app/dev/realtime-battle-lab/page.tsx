import { notFound } from "next/navigation";
import { RealtimeBattleLab } from "@/features/battle-realtime/components/RealtimeBattleLab";

export default function RealtimeBattleLabPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <RealtimeBattleLab />;
}
