/**
 * One audio graph for the studio: the active clip plays through the speakers and into recordings, and the
 * microphone joins only the recording mix. Browsers without Web Audio record the microphone alone.
 */
interface AudioMix { context: AudioContext; recording: MediaStreamAudioDestinationNode }
let mix: AudioMix | null = null;
const clips = new WeakMap<HTMLMediaElement, { source: MediaElementAudioSourceNode; gain: GainNode }>();

/** Creates or resumes the mix. Browsers only let it play after the page has been clicked or typed in. */
export function audioMix(): AudioMix | null {
  if (typeof AudioContext === 'undefined') return null;
  if (!mix) {
    const context = new AudioContext();
    mix = { context, recording: context.createMediaStreamDestination() };
  }
  if (mix.context.state === 'suspended') void mix.context.resume().catch(() => {});
  return mix;
}

/** Routes a clip's sound into the mix and unmutes it; the returned handle sets its level and disconnects it. */
export function connectClip(element: HTMLMediaElement) {
  const current = audioMix();
  if (!current) return null;
  let clip = clips.get(element);
  // An element can be wrapped only once, so reconnecting reuses its nodes.
  if (!clip) {
    clip = { source: current.context.createMediaElementSource(element), gain: current.context.createGain() };
    clip.source.connect(clip.gain);
    clips.set(element, clip);
  }
  const { gain } = clip;
  gain.connect(current.context.destination);
  gain.connect(current.recording);
  element.muted = false;
  return {
    setVolume: (volume: number) => { gain.gain.value = volume; },
    disconnect: () => { gain.disconnect(); element.muted = true; },
  };
}
