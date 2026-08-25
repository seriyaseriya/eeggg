"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DIALOGUE_EDITOR_CHARACTER_OPTIONS,
  DIALOGUE_EDITOR_ENTRIES,
} from "@/features/dialogue-editor/logic/dialogueEditorRegistry";
import type { DialogueOverrideMap } from "@/features/dialogue/logic/dialogueOverrides";
import type { DialogueCharacterId, DialogueLine } from "@/features/dialogue/logic/dialogueTypes";
import { createDialogueVoiceSrc } from "@/features/dialogue/logic/dialogueVoice";

type ApiPayload = {
  ok?: boolean;
  error?: string;
  exists?: boolean;
  dialogueOverrides?: unknown;
  revision?: string;
};

const readApiPayload = async (response: Response): Promise<ApiPayload> => {
  const source = await response.text();
  if (source.trim().length === 0) return {};
  try {
    return JSON.parse(source) as ApiPayload;
  } catch {
    return { error: source };
  }
};

const parseOverrides = (value: unknown): DialogueOverrideMap =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? value as DialogueOverrideMap : {};

const HERO_SPEAKER_ID: DialogueCharacterId = "hero-tamagou";
const reactionOptions = [
  { label: "None", value: "" },
  { label: "!", value: "exclamation" },
  { label: "?", value: "question" },
  { label: "!?", value: "surprise" },
] as const;
const HERO_SPEAKER_NAME = "タマゴゥ";

const getEditableLines = (dialogueId: string, overrides: DialogueOverrideMap): DialogueLine[] => {
  const entry = DIALOGUE_EDITOR_ENTRIES.find((candidate) => candidate.dialogueId === dialogueId) ?? DIALOGUE_EDITOR_ENTRIES[0];
  return [...(overrides[dialogueId]?.lines ?? entry.dialogue.lines)].map((line) => ({ ...line }));
};

const getDialogueSpeakerName = (dialogueId: string, overrides: DialogueOverrideMap) => {
  const entry = DIALOGUE_EDITOR_ENTRIES.find((candidate) => candidate.dialogueId === dialogueId) ?? DIALOGUE_EDITOR_ENTRIES[0];
  return overrides[dialogueId]?.speakerName ?? entry.dialogue.speakerName ?? "";
};

export const DialogueEditor = () => {
  const firstEntry = DIALOGUE_EDITOR_ENTRIES[0];
  const [selectedAreaId, setSelectedAreaId] = useState(firstEntry.areaId);
  const [selectedMapId, setSelectedMapId] = useState(firstEntry.mapId);
  const [selectedNpcId, setSelectedNpcId] = useState(firstEntry.npcId);
  const [selectedDialogueId, setSelectedDialogueId] = useState(firstEntry.dialogueId);
  const [dialogueOverrides, setDialogueOverrides] = useState<DialogueOverrideMap>({});
  const [revision, setRevision] = useState<string | null>(null);
  const [message, setMessage] = useState("Loading...");
  const [voiceExistsById, setVoiceExistsById] = useState<Record<string, boolean>>({});
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const areaOptions = useMemo(
    () => [...new Map(DIALOGUE_EDITOR_ENTRIES.map((entry) => [entry.areaId, entry.areaLabel])).entries()],
    [],
  );
  const mapOptions = useMemo(
    () => [...new Map(DIALOGUE_EDITOR_ENTRIES.filter((entry) => entry.areaId === selectedAreaId).map((entry) => [entry.mapId, entry.mapLabel])).entries()],
    [selectedAreaId],
  );
  const npcOptions = useMemo(
    () => [...new Map(DIALOGUE_EDITOR_ENTRIES.filter((entry) => entry.areaId === selectedAreaId && entry.mapId === selectedMapId).map((entry) => [entry.npcId, entry.npcLabel])).entries()],
    [selectedAreaId, selectedMapId],
  );
  const dialogueOptions = useMemo(
    () => DIALOGUE_EDITOR_ENTRIES.filter((entry) => entry.areaId === selectedAreaId && entry.mapId === selectedMapId && entry.npcId === selectedNpcId),
    [selectedAreaId, selectedMapId, selectedNpcId],
  );
  const selectedEntry = DIALOGUE_EDITOR_ENTRIES.find((entry) => entry.dialogueId === selectedDialogueId) ?? firstEntry;
  const editableLines = getEditableLines(selectedDialogueId, dialogueOverrides);
  const dialogueSpeakerName = getDialogueSpeakerName(selectedDialogueId, dialogueOverrides);
  const hasSelectedOverride = Object.hasOwn(dialogueOverrides, selectedDialogueId);
  const speakerOptions = useMemo(() => {
    const preferred = [
      { characterId: HERO_SPEAKER_ID, displayName: HERO_SPEAKER_NAME },
      {
        characterId: selectedEntry.dialogue.partnerCharacterId,
        displayName: selectedEntry.dialogue.speakerName ?? selectedEntry.npcLabel,
      },
    ];
    const optionsById = new Map<DialogueCharacterId, string>();
    for (const option of preferred) optionsById.set(option.characterId, option.displayName);
    for (const option of DIALOGUE_EDITOR_CHARACTER_OPTIONS) {
      if (!optionsById.has(option.characterId)) optionsById.set(option.characterId, option.displayName);
    }
    return [...optionsById.entries()].map(([characterId, displayName]) => ({ characterId, displayName }));
  }, [selectedEntry.dialogue.partnerCharacterId, selectedEntry.dialogue.speakerName, selectedEntry.npcLabel]);

  const replaceSelectedOverride = useCallback(
    (updater: (current: { speakerName?: string; lines: DialogueLine[] }) => { speakerName?: string; lines: DialogueLine[] }) => {
      setDialogueOverrides((current) => {
        const next = updater({
          speakerName: getDialogueSpeakerName(selectedDialogueId, current),
          lines: getEditableLines(selectedDialogueId, current),
        });
        return {
          ...current,
          [selectedDialogueId]: {
            ...(next.speakerName && next.speakerName.length > 0 ? { speakerName: next.speakerName } : {}),
            lines: next.lines,
          },
        };
      });
    },
    [selectedDialogueId],
  );

  const load = useCallback(async () => {
    setMessage("Loading...");
    try {
      const response = await fetch("/api/dev/dialogue-editor", { method: "GET" });
      const payload = await readApiPayload(response);
      if (!response.ok) throw new Error(payload.error ?? "Load failed.");
      if (typeof payload.revision !== "string") throw new Error("Dialogue revision is missing.");
      setDialogueOverrides(parseOverrides(payload.dialogueOverrides));
      setRevision(payload.revision);
      setMessage("Loaded.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Load failed.");
    }
  }, []);

  const save = useCallback(async () => {
    if (!revision) {
      setMessage("Reloadしてから保存してください。");
      return;
    }
    setMessage("Saving...");
    try {
      const response = await fetch("/api/dev/dialogue-editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dialogueOverrides, expectedRevision: revision }),
      });
      const payload = await readApiPayload(response);
      if (!response.ok) throw new Error(payload.error ?? "Save failed.");
      if (typeof payload.revision !== "string") throw new Error("Dialogue revision is missing.");
      setDialogueOverrides(parseOverrides(payload.dialogueOverrides));
      setRevision(payload.revision);
      setMessage("Saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Save failed.");
    }
  }, [dialogueOverrides, revision]);

  useEffect(() => {
    const loadTimer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(loadTimer);
  }, [load]);

  useEffect(() => {
    const voiceIds = editableLines.map((line) => line.voiceId?.trim()).filter((voiceId): voiceId is string => Boolean(voiceId));
    for (const voiceId of voiceIds) {
      if (voiceId in voiceExistsById) continue;
      void fetch(`/api/dev/dialogue-editor/voice?voiceId=${encodeURIComponent(voiceId)}`)
        .then((response) => readApiPayload(response))
        .then((payload) => setVoiceExistsById((current) => ({ ...current, [voiceId]: payload.exists === true })))
        .catch(() => setVoiceExistsById((current) => ({ ...current, [voiceId]: false })));
    }
  }, [editableLines, voiceExistsById]);

  const updateLine = (index: number, line: DialogueLine) => {
    replaceSelectedOverride((current) => ({
      ...current,
      lines: current.lines.map((candidate, candidateIndex) => candidateIndex === index ? line : candidate),
    }));
  };

  const updateLineSpeaker = (index: number, speakerId: DialogueCharacterId) => {
    const option = speakerOptions.find((candidate) => candidate.characterId === speakerId);
    updateLine(index, {
      ...editableLines[index],
      speakerId,
      speakerName: option?.displayName,
    });
  };

  const previewVoice = (voiceId: string) => {
    previewAudioRef.current?.pause();
    if (!voiceId.trim()) return;
    const audio = new Audio(createDialogueVoiceSrc(voiceId.trim()));
    previewAudioRef.current = audio;
    void audio.play().catch(() => undefined);
  };

  const clearSelectedOverride = () => {
    setDialogueOverrides((current) => {
      const next = { ...current };
      delete next[selectedDialogueId];
      return next;
    });
  };

  return (
    <main className="min-h-screen bg-[#f6efe0] p-5 text-[#2f2418]">
      <div className="mx-auto grid max-w-[1280px] grid-cols-[18rem_1fr] gap-4">
        <aside className="rounded-lg border-2 border-[#6b4424] bg-[#fff8e8] p-4">
          <h1 className="text-xl font-black">Dialogue Editor</h1>
          <label className="mt-4 block text-xs font-black">Area</label>
          <select className="mt-1 w-full rounded border px-2 py-1" value={selectedAreaId} onChange={(event) => {
            const areaId = event.target.value;
            const entry = DIALOGUE_EDITOR_ENTRIES.find((candidate) => candidate.areaId === areaId) ?? firstEntry;
            setSelectedAreaId(entry.areaId);
            setSelectedMapId(entry.mapId);
            setSelectedNpcId(entry.npcId);
            setSelectedDialogueId(entry.dialogueId);
          }}>
            {areaOptions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <label className="mt-3 block text-xs font-black">Map</label>
          <select className="mt-1 w-full rounded border px-2 py-1" value={selectedMapId} onChange={(event) => {
            const mapId = event.target.value;
            const entry = DIALOGUE_EDITOR_ENTRIES.find((candidate) => candidate.areaId === selectedAreaId && candidate.mapId === mapId) ?? firstEntry;
            setSelectedMapId(entry.mapId);
            setSelectedNpcId(entry.npcId);
            setSelectedDialogueId(entry.dialogueId);
          }}>
            {mapOptions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <label className="mt-3 block text-xs font-black">NPC</label>
          <select className="mt-1 w-full rounded border px-2 py-1" value={selectedNpcId} onChange={(event) => {
            const npcId = event.target.value;
            const entry = DIALOGUE_EDITOR_ENTRIES.find((candidate) => candidate.areaId === selectedAreaId && candidate.mapId === selectedMapId && candidate.npcId === npcId) ?? firstEntry;
            setSelectedNpcId(entry.npcId);
            setSelectedDialogueId(entry.dialogueId);
          }}>
            {npcOptions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <label className="mt-3 block text-xs font-black">Conversation</label>
          <select className="mt-1 w-full rounded border px-2 py-1" value={selectedDialogueId} onChange={(event) => setSelectedDialogueId(event.target.value)}>
            {dialogueOptions.map((entry) => <option key={entry.dialogueId} value={entry.dialogueId}>{entry.dialogueLabel}</option>)}
          </select>
          <p className="mt-3 rounded border px-2 py-1 text-xs font-black">
            {hasSelectedOverride ? "Overrideあり" : "Original"}
          </p>
          <div className="mt-4 flex gap-2">
            <button className="rounded bg-[#4f8d55] px-3 py-2 text-sm font-black text-white" type="button" onClick={() => void save()}>Save</button>
            <button className="rounded bg-[#fff0b9] px-3 py-2 text-sm font-black" type="button" onClick={() => void load()}>Reload</button>
          </div>
          <button
            className="mt-2 w-full rounded border border-[#9d2d24] px-3 py-2 text-xs font-black text-[#9d2d24] disabled:opacity-45"
            type="button"
            disabled={!hasSelectedOverride}
            onClick={clearSelectedOverride}
          >
            Overrideを解除して元の文章に戻す
          </button>
          <p className="mt-3 whitespace-pre-line text-xs font-bold">{message}</p>
        </aside>

        <section className="rounded-lg border-2 border-[#6b4424] bg-[#fffdf5] p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black text-[#7f5a2d]">{selectedEntry.mapLabel} / {selectedEntry.npcLabel}</p>
              <h2 className="text-2xl font-black">{selectedDialogueId}</h2>
            </div>
            <label className="w-64 text-xs font-black">
              speakerName
              <input
                className="mt-1 w-full rounded border px-2 py-1"
                value={dialogueSpeakerName}
                onChange={(event) => replaceSelectedOverride((current) => ({ ...current, speakerName: event.target.value }))}
              />
            </label>
          </div>

          <div className="mt-4 space-y-3">
            {editableLines.map((line, index) => (
              <div key={`${selectedDialogueId}-${index}`} className="rounded-lg border bg-[#fff8e8] p-3">
                <div className="grid grid-cols-[12rem_12rem_1fr_8rem_auto] gap-2">
                  <select className="rounded border px-2 py-1" value={line.speakerId} onChange={(event) => updateLineSpeaker(index, event.target.value as DialogueLine["speakerId"])}>
                    {speakerOptions.map((option) => <option key={option.characterId} value={option.characterId}>{option.displayName}</option>)}
                  </select>
                  <input className="rounded border px-2 py-1" placeholder="speakerName" value={line.speakerName ?? ""} onChange={(event) => updateLine(index, { ...line, speakerName: event.target.value || undefined })} />
                  <input className="rounded border px-2 py-1" placeholder="voiceId" value={line.voiceId ?? ""} onChange={(event) => updateLine(index, { ...line, voiceId: event.target.value || undefined })} />
                  <select className="rounded border px-2 py-1" value={line.reaction ?? ""} onChange={(event) => updateLine(index, { ...line, reaction: event.target.value ? event.target.value as DialogueLine["reaction"] : undefined })}>
                    {reactionOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                  <button className="rounded border px-2 py-1 text-xs font-black" type="button" onClick={() => previewVoice(line.voiceId ?? "")}>Preview</button>
                </div>
                {line.voiceId ? (
                  <p className="mt-1 text-xs font-bold text-[#7f5a2d]">
                    {createDialogueVoiceSrc(line.voiceId)} / {voiceExistsById[line.voiceId] ? "file found" : "file missing"}
                  </p>
                ) : null}
                <textarea className="mt-2 min-h-24 w-full rounded border px-2 py-1" value={line.text} onChange={(event) => updateLine(index, { ...line, text: event.target.value })} />
                <div className="mt-2 flex gap-2">
                  <button className="rounded border px-2 py-1 text-xs font-black" type="button" onClick={() => replaceSelectedOverride((current) => ({ ...current, lines: current.lines.filter((_, lineIndex) => lineIndex !== index) }))}>Delete</button>
                  <button className="rounded border px-2 py-1 text-xs font-black" type="button" disabled={index === 0} onClick={() => replaceSelectedOverride((current) => {
                    const lines = [...current.lines];
                    [lines[index - 1], lines[index]] = [lines[index], lines[index - 1]];
                    return { ...current, lines };
                  })}>Up</button>
                  <button className="rounded border px-2 py-1 text-xs font-black" type="button" disabled={index === editableLines.length - 1} onClick={() => replaceSelectedOverride((current) => {
                    const lines = [...current.lines];
                    [lines[index], lines[index + 1]] = [lines[index + 1], lines[index]];
                    return { ...current, lines };
                  })}>Down</button>
                </div>
              </div>
            ))}
          </div>
          <button className="mt-4 rounded bg-[#6b4424] px-3 py-2 text-sm font-black text-white" type="button" onClick={() => replaceSelectedOverride((current) => ({
            ...current,
            lines: [...current.lines, { speakerId: selectedEntry.dialogue.partnerCharacterId, text: "" }],
          }))}>Add line</button>
        </section>
      </div>
    </main>
  );
};
