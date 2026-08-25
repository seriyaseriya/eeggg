import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DIALOGUE_EDITOR_CHARACTER_OPTIONS } from "@/features/dialogue-editor/logic/dialogueEditorRegistry";
import type { DialogueOverrideMap } from "@/features/dialogue/logic/dialogueOverrides";
import type { DialogueCharacterId, DialogueReaction } from "@/features/dialogue/logic/dialogueTypes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const dialogueOverridesPath = path.join(process.cwd(), "features", "dialogue", "data", "dialogueOverrides.json");
const conflictMessage = "このDialogueは別の操作で更新されています。Reloadしてから再編集してください。";
const validSpeakerIds = new Set(DIALOGUE_EDITOR_CHARACTER_OPTIONS.map((option) => option.characterId));
const validReactions = new Set(["exclamation", "question", "surprise"]);

const createRevision = (source: string) => createHash("sha256").update(source).digest("hex");

const denyProduction = () =>
  Response.json({ ok: false, error: "Dialogue editor save API is only available in development." }, { status: 404 });

const toErrorMessage = (error: unknown) => (error instanceof Error ? error.message : "Unknown dialogue editor API error.");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asString = (value: unknown, label: string) => {
  if (typeof value !== "string") throw new Error(`${label} must be a string.`);
  return value;
};

const asDialogueCharacterId = (value: unknown, label: string): DialogueCharacterId => {
  const speakerId = asString(value, label);
  if (!validSpeakerIds.has(speakerId as DialogueCharacterId)) throw new Error(`${label} is unknown.`);
  return speakerId as DialogueCharacterId;
};

const asDialogueReaction = (value: unknown, label: string): DialogueReaction => {
  const reaction = asString(value, label);
  if (!validReactions.has(reaction)) throw new Error(`${label} is unknown.`);
  return reaction as DialogueReaction;
};

const parseDialogueOverrides = (value: unknown): DialogueOverrideMap => {
  if (!isRecord(value)) throw new Error("dialogueOverrides must be an object.");
  return Object.fromEntries(
    Object.entries(value).map(([dialogueId, override]) => {
      if (!isRecord(override)) throw new Error(`${dialogueId} must be an object.`);
      const linesValue = override.lines;
      const lines = linesValue === undefined
        ? undefined
        : (() => {
            if (!Array.isArray(linesValue)) throw new Error(`${dialogueId}.lines must be an array.`);
            return linesValue.map((line, index) => {
              if (!isRecord(line)) throw new Error(`${dialogueId}.lines[${index}] must be an object.`);
              const speakerId = asDialogueCharacterId(line.speakerId, `${dialogueId}.lines[${index}].speakerId`);
              const speakerName = line.speakerName === undefined ? undefined : asString(line.speakerName, `${dialogueId}.lines[${index}].speakerName`);
              const voiceId = line.voiceId === undefined ? undefined : asString(line.voiceId, `${dialogueId}.lines[${index}].voiceId`).trim();
              const reaction = line.reaction === undefined ? undefined : asDialogueReaction(line.reaction, `${dialogueId}.lines[${index}].reaction`);
              return {
                speakerId,
                ...(speakerName && speakerName.trim().length > 0 ? { speakerName: speakerName.trim() } : {}),
                text: asString(line.text, `${dialogueId}.lines[${index}].text`),
                ...(voiceId && voiceId.length > 0 ? { voiceId } : {}),
                ...(reaction ? { reaction } : {}),
              };
            });
          })();
      const speakerName = override.speakerName === undefined ? undefined : asString(override.speakerName, `${dialogueId}.speakerName`).trim();
      return [
        dialogueId,
        {
          ...(speakerName ? { speakerName } : {}),
          ...(lines ? { lines } : {}),
        },
      ];
    }),
  );
};

export const GET = async () => {
  try {
    if (process.env.NODE_ENV === "production") return denyProduction();
    const source = await readFile(dialogueOverridesPath, "utf8");
    const dialogueOverrides = parseDialogueOverrides(JSON.parse(source) as unknown);
    return Response.json({ ok: true, dialogueOverrides, revision: createRevision(source) });
  } catch (error) {
    return Response.json({ ok: false, error: toErrorMessage(error) }, { status: 500 });
  }
};

export const POST = async (request: Request) => {
  try {
    if (process.env.NODE_ENV === "production") return denyProduction();
    const source = await request.text();
    if (source.trim().length === 0) return Response.json({ ok: false, error: "Request body is empty." }, { status: 400 });
    const payload = JSON.parse(source) as unknown;
    if (!isRecord(payload)) return Response.json({ ok: false, error: "Request body must be an object." }, { status: 400 });
    const expectedRevision = typeof payload.expectedRevision === "string" ? payload.expectedRevision : "";
    const dialogueOverrides = parseDialogueOverrides(payload.dialogueOverrides);
    if (expectedRevision.length === 0) return Response.json({ ok: false, error: conflictMessage }, { status: 409 });
    const currentSource = await readFile(dialogueOverridesPath, "utf8");
    const currentRevision = createRevision(currentSource);
    if (expectedRevision !== currentRevision) {
      return Response.json({ ok: false, error: conflictMessage, revision: currentRevision }, { status: 409 });
    }
    const nextSource = `${JSON.stringify(dialogueOverrides, null, 2)}\n`;
    await writeFile(dialogueOverridesPath, nextSource, "utf8");
    return Response.json({ ok: true, dialogueOverrides, revision: createRevision(nextSource) });
  } catch (error) {
    return Response.json({ ok: false, error: toErrorMessage(error) }, { status: 400 });
  }
};
