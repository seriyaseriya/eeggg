import { notFound } from "next/navigation";
import { OpeningPreviewClient } from "@/features/presentation/components/OpeningPreviewClient";

export default function OpeningPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <OpeningPreviewClient />;
}
