import { useSyncExternalStore } from 'react';

/*
 * Music: Suno tracks, two takes per theme, crossfaded into each other so there is no loop seam.
 * Effects: Suno one-shots listed in public/sfx/manifest.json. Any name missing there is synthesised here.
 */

export type Theme = 'lobby' | 'question' | 'scores' | 'podium';
const LEVEL: Record<Theme, number> = { lobby: 0.45, question: 0.5, scores: 0.45, podium: 0.65 };
const FADE = 1.2;

let muted = localStorage.getItem('blurtzy.muted') === '1';
const listeners = new Set<() => void>();
export const useMuted = () =>
  useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => muted);

export function toggleMuted() {
  muted = !muted;
  localStorage.setItem('blurtzy.muted', muted ? '1' : '0');
  if (current) current.audio.muted = muted;
  if (master) master.gain.value = muted ? 0 : 0.7;
  listeners.forEach((l) => l());
}

// ---- music ----

interface Deck { theme: Theme; audio: HTMLAudioElement }
let current: Deck | null = null;
const nextTake: Record<Theme, number> = { lobby: 1, question: 1, scores: 1, podium: 1 };

function fade(audio: HTMLAudioElement, to: number, seconds: number, done?: () => void) {
  const from = audio.volume;
  const start = performance.now();
  const id = setInterval(() => {
    const x = Math.min(1, (performance.now() - start) / (seconds * 1000));
    audio.volume = from + (to - from) * x;
    if (x === 1) {
      clearInterval(id);
      done?.();
    }
  }, 40);
}

/*
 * Tracks are fetched whole instead of streamed: Quinoa's dev proxy drops the Content-Range header
 * from partial responses, and browsers then refuse to play the file.
 */
const tracks = new Map<string, Promise<string>>();
function track(theme: Theme, take: number) {
  const url = `/music/${theme}-${take}.mp3`;
  let loading = tracks.get(url);
  if (!loading) {
    loading = fetch(url).then(async (res) => {
      if (!res.ok) throw new Error(`${url} answered ${res.status}`);
      return URL.createObjectURL(await res.blob());
    });
    loading.catch(() => tracks.delete(url));
    tracks.set(url, loading);
  }
  return loading;
}

/** Fetches every theme early so phase changes don't wait for the network. */
export function preloadMusic() {
  (Object.keys(LEVEL) as Theme[]).forEach((theme) => track(theme, nextTake[theme]).catch(() => {}));
}

async function start(deck: Deck, take: number, fadeIn: boolean) {
  const { theme, audio } = deck;
  try {
    audio.src = await track(theme, take);
    if (current !== deck) return;
    await audio.play();
    if (fadeIn) fade(audio, LEVEL[theme], FADE / 2);
  } catch (e) {
    if (current !== deck) return;
    if (e instanceof DOMException && e.name === 'NotAllowedError') {
      // After a reload browsers want a tap or key press before they play sound.
      const retry = () => {
        removeEventListener('pointerdown', retry);
        removeEventListener('keydown', retry);
        if (current === deck) void start(deck, take, fadeIn);
      };
      addEventListener('pointerdown', retry);
      addEventListener('keydown', retry);
    } else {
      console.error(`Music "${theme}" could not be played.`, e);
    }
  }
}

function spin(theme: Theme) {
  const old = current;
  if (old) fade(old.audio, 0, FADE, () => old.audio.pause());
  const audio = new Audio();
  const take = nextTake[theme];
  nextTake[theme] = nextTake[theme] === 1 ? 2 : 1;
  audio.muted = muted;
  audio.volume = old ? 0 : LEVEL[theme];
  const deck: Deck = { theme, audio };
  current = deck;
  audio.ontimeupdate = () => {
    if (current === deck && audio.duration - audio.currentTime < FADE + 0.3) spin(theme);
  };
  void start(deck, take, !!old);
}

export function playMusic(theme: Theme | null) {
  if (theme === (current?.theme ?? null)) return;
  if (theme) return spin(theme);
  const old = current;
  current = null;
  if (old) fade(old.audio, 0, 0.5, () => old.audio.pause());
}

// ---- effects ----

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer;
const samples = new Map<string, AudioBuffer>();

function audio(): { ctx: AudioContext; out: GainNode } {
  if (!ctx || !master) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.7;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return { ctx, out: master };
}

async function loadSamples() {
  try {
    // An offline context can decode before the first tap, when a real one isn't allowed to run yet.
    const decoder = new OfflineAudioContext(1, 1, 44100);
    const manifest = (await (await fetch('/sfx/manifest.json')).json()) as Record<string, string>;
    await Promise.all(Object.entries(manifest).map(async ([name, file]) => {
      const bytes = await (await fetch(`/sfx/${file}`)).arrayBuffer();
      samples.set(name, await decoder.decodeAudioData(bytes));
    }));
  } catch (e) {
    console.warn('Some sound files could not be loaded, using built-in sounds.', e);
  }
}
void loadSamples();

interface Tone { from: number; to?: number; at?: number; dur: number; gain?: number; type?: OscillatorType; wobble?: number }

function tone({ from, to = from, at = 0, dur, gain = 0.25, type = 'sine', wobble = 0 }: Tone) {
  const { ctx, out } = audio();
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  if (wobble) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = wobble;
    depth.gain.value = from * 0.25;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + dur);
  }
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise({ from, to = from, at = 0, dur, gain = 0.3, q = 1 }: Omit<Tone, 'type' | 'wobble'> & { q?: number }) {
  const { ctx, out } = audio();
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(amp).connect(out);
  src.start(t);
  src.stop(t + dur);
}

const notes = (list: number[], step: number, dur: number, type: OscillatorType, gain = 0.2) =>
  list.forEach((f, i) => tone({ from: f, at: i * step, dur, type, gain }));

/** A bubble of goo bursting: a round bloop, a soft splash and droplets landing. No buzzing, or it sounds like a fart. */
const goo = (pitch: number, dur: number, gain: number, droplets: number) => {
  tone({ from: pitch, to: pitch * 3, dur, gain });
  noise({ from: 1600, to: 500, at: dur * 0.7, dur: dur * 1.2, gain: gain * 0.45, q: 0.8 });
  for (let i = 0; i < droplets; i++) {
    const drop = 500 + Math.random() * 700;
    tone({ from: drop, to: drop * 1.9, at: dur + i * 0.055 + Math.random() * 0.03, dur: 0.07, gain: gain * 0.4 });
  }
};

const synth = {
  pop: () => tone({ from: 320, to: 980, dur: 0.09, gain: 0.3 }),
  join: () => { tone({ from: 180, to: 620, dur: 0.16, gain: 0.3 }); tone({ from: 700, to: 1100, at: 0.12, dur: 0.1 }); },
  leave: () => tone({ from: 620, to: 140, dur: 0.25, gain: 0.25 }),
  'blurt-small': () => goo(260, 0.1, 0.3, 1),
  'blurt-big': () => goo(190, 0.15, 0.38, 4),
  'blurt-mega': () => { goo(130, 0.2, 0.45, 9); tone({ from: 110, to: 45, dur: 0.35, gain: 0.4 }); },
  ready: () => { [0, 0.9, 1.8].forEach((at) => tone({ from: 440, to: 470, at, dur: 0.16, type: 'triangle', gain: 0.3 })); tone({ from: 880, at: 2.7, dur: 0.4, type: 'triangle', gain: 0.3 }); },
  tick: () => tone({ from: 1250, to: 900, dur: 0.05, type: 'square', gain: 0.08 }),
  'times-up': () => { tone({ from: 330, to: 90, dur: 0.6, type: 'sawtooth', gain: 0.18, wobble: 9 }); noise({ from: 2000, to: 150, dur: 0.4 }); },
  right: () => notes([523, 659, 784, 1175], 0.075, 0.28, 'triangle', 0.26),
  wrong: () => { tone({ from: 240, to: 150, dur: 0.28, type: 'triangle', gain: 0.3, wobble: 7 }); tone({ from: 170, to: 70, at: 0.26, dur: 0.5, type: 'triangle', gain: 0.3, wobble: 6 }); },
  fizz: () => { for (let i = 0; i < 9; i++) tone({ from: 700 + i * 140, to: 1200 + i * 170, at: i * 0.045, dur: 0.06, gain: 0.13 }); },
  scores: () => noise({ from: 250, to: 3200, dur: 0.45, gain: 0.35, q: 2 }),
  drumroll: () => { for (let i = 0; i < 62; i++) noise({ from: 260, at: i * 0.055, dur: 0.06, gain: 0.08 + i * 0.004, q: 0.8 }); },
  champion: () => { noise({ from: 600, to: 3000, dur: 0.12, gain: 0.6 }); notes([392, 523, 659, 784, 1047], 0.1, 0.5, 'sawtooth', 0.12); },
} satisfies Record<string, () => void>;

export type Sfx = keyof typeof synth;

/** Sounds that repeat a lot get a slightly different pitch each time. */
const VARIED = new Set<Sfx>(['pop', 'join', 'leave', 'blurt-small', 'blurt-big', 'blurt-mega']);

export function sfx(name: Sfx) {
  const { ctx, out } = audio();
  const sample = samples.get(name);
  if (!sample) return synth[name]();
  const src = ctx.createBufferSource();
  src.buffer = sample;
  if (VARIED.has(name)) src.playbackRate.value = 0.9 + Math.random() * 0.22;
  src.connect(out);
  src.start();
}

/** Rubber squeak that climbs while an answer is held. Returns the off switch. */
export function inflate(seconds: number) {
  const { ctx, out } = audio();
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(130, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(780, ctx.currentTime + seconds);
  amp.gain.setValueAtTime(0.0001, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.15);
  osc.connect(amp).connect(out);
  osc.start();
  return () => {
    amp.gain.cancelScheduledValues(ctx.currentTime);
    amp.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    osc.stop(ctx.currentTime + 0.1);
  };
}
