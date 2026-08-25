export type AudioElementGainConnection = {
  gainNode?: GainNode;
  setGain: (gain: number) => void;
  disconnect: () => void;
};

type WindowWithWebkitAudioContext = Window & {
  webkitAudioContext?: typeof AudioContext;
};

const getAudioContextConstructor = () => {
  if (typeof window === "undefined") return undefined;
  const currentWindow = window as WindowWithWebkitAudioContext;
  return typeof AudioContext !== "undefined" ? AudioContext : currentWindow.webkitAudioContext;
};

export const clampAudioElementVolume = (volume: number): number => Math.max(0, Math.min(1, volume));

export const createAudioContext = (): AudioContext | undefined => {
  const AudioContextConstructor = getAudioContextConstructor();
  return AudioContextConstructor ? new AudioContextConstructor() : undefined;
};

export const connectAudioElementGain = (
  audio: HTMLAudioElement,
  audioContext: AudioContext | undefined,
  initialGain: number,
): AudioElementGainConnection => {
  if (!audioContext) {
    return {
      setGain: () => undefined,
      disconnect: () => undefined,
    };
  }

  const sourceNode = audioContext.createMediaElementSource(audio);
  const gainNode = audioContext.createGain();
  gainNode.gain.value = Math.max(0, initialGain);
  sourceNode.connect(gainNode);
  gainNode.connect(audioContext.destination);
  if (audioContext.state === "suspended") void audioContext.resume();

  return {
    gainNode,
    setGain: (gain: number) => {
      gainNode.gain.value = Math.max(0, gain);
    },
    disconnect: () => {
      sourceNode.disconnect();
      gainNode.disconnect();
    },
  };
};
