import { access } from "node:fs/promises";
import path from "node:path";
import { createDialogueVoiceSrc } from "@/features/dialogue/logic/dialogueVoice";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const voicesDirectory = path.join(process.cwd(), "public", "audio", "voices");
const voiceIdPattern = /^[a-z0-9][a-z0-9-_]*$/i;

export const GET = async (request: Request) => {
  if (process.env.NODE_ENV === "production") {
    return Response.json({ ok: false, error: "Dialogue voice API is only available in development." }, { status: 404 });
  }

  const voiceId = new URL(request.url).searchParams.get("voiceId")?.trim() ?? "";
  if (!voiceIdPattern.test(voiceId)) {
    return Response.json({ ok: false, exists: false, error: "Invalid voiceId." }, { status: 400 });
  }

  const filePath = path.join(voicesDirectory, `${voiceId}.mp3`);
  try {
    await access(filePath);
    return Response.json({ ok: true, exists: true, src: createDialogueVoiceSrc(voiceId) });
  } catch {
    return Response.json({ ok: true, exists: false, src: createDialogueVoiceSrc(voiceId) });
  }
};
