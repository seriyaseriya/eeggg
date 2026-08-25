import { notFound } from "next/navigation";
import { BattleLab } from "@/features/battle-lab/components/BattleLab";

export default function BattleLabPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <BattleLab />;
}
