import { notFound } from "next/navigation";
import { RealtimeProductionBattleDevPage } from "@/features/battle-realtime/components/RealtimeProductionBattleDevPage";

export default function RealtimeProductionBattlePage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <RealtimeProductionBattleDevPage />;
}
