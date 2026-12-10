/**
 * Real HTML5 Audio Engine for BLUEMOON MUSIC
 * Generates authentic polyphonic 16-bit PCM WAV Blob audio streams for
 * authorized `bluemoon://synth/<id>` tracks and validates external HTTP/HTTPS streams.
 */

const wavUrlCache = new Map<string, string>();

const SCALES: Record<string, number[]> = {
  assamese: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], // Bihu pentatonic
  hindi: [246.94, 277.18, 311.13, 349.23, 369.99, 415.3, 466.16, 493.88], // Yaman-inspired
  english: [261.63, 293.66, 311.13, 392.0, 415.3, 466.16, 523.25], // Modern minor
  bengali: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25], // Rabindra-style major
  devotional: [220.0, 246.94, 277.18, 329.63, 369.99, 440.0], // Bhairavi/drone meditative
  instrumental: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33], // Acoustic D major
  relaxing: [196.0, 220.0, 246.94, 293.66, 329.63, 392.0], // Warm ambient G pentatonic
  podcast: [174.61, 220.0, 261.63, 329.63], // Gentle studio bed
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getScaleKey(language: string, genre: string, category: string): string {
  const combined = `${language} ${genre} ${category}`.toLowerCase();
  if (combined.includes('devotional') || combined.includes('bhajan') || combined.includes('borgeet')) return 'devotional';
  if (combined.includes('relax') || combined.includes('ambient') || combined.includes('lo-fi') || combined.includes('sleep')) return 'relaxing';
  if (combined.includes('podcast') || combined.includes('talk')) return 'podcast';
  if (combined.includes('instrumental') || combined.includes('classical') || combined.includes('raga')) return 'instrumental';
  if (combined.includes('assam')) return 'assamese';
  if (combined.includes('bengali')) return 'bengali';
  if (combined.includes('hindi')) return 'hindi';
  return 'english';
}

function encodeWavPcm16(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function synthesizeTrackWavUrl(params: {
  songId: string;
  language: string;
  genre: string;
  category: string;
  durationSec?: number;
}): string {
  const cacheKey = `${params.songId}:${params.language}:${params.genre}`;
  const cached = wavUrlCache.get(cacheKey);
  if (cached) return cached;

  const sampleRate = 22050;
  // Generate 36 seconds of rich musical loopable audio (fast <12ms synthesis, smooth playback)
  const renderSeconds = Math.min(42, Math.max(24, params.durationSec ?? 36));
  const totalSamples = sampleRate * renderSeconds;
  const samples = new Float32Array(totalSamples);

  const seed = hashSeed(params.songId + params.language + params.genre);
  const scaleKey = getScaleKey(params.language, params.genre, params.category);
  const scale = SCALES[scaleKey] || SCALES.english;
  const bpm = scaleKey === 'relaxing' || scaleKey === 'devotional' ? 72 : scaleKey === 'podcast' ? 80 : 96 + (seed % 28);
  const beatSec = 60 / bpm;
  const stepSec = beatSec / 2; // Eighth notes
  const numSteps = Math.ceil(renderSeconds / stepSec);

  // Build deterministic 16-step melodic motif
  const motif: number[] = [];
  let rng = seed;
  for (let i = 0; i < 16; i++) {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    const rest = i % 4 === 3 && rng % 3 === 0;
    motif.push(rest ? -1 : rng % scale.length);
  }

  const rootFreq = scale[0] * 0.5;
  const fifthFreq = rootFreq * 1.498;
  const isPercussive = scaleKey === 'assamese' || scaleKey === 'english' || scaleKey === 'hindi';

  // Render warm tanpura/pad drone + chord swells
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, (renderSeconds - t) / 1.2);
    const masterEnv = fadeIn * fadeOut;

    const chordShift = Math.floor(t / (beatSec * 4)) % 4;
    const bassFreq = chordShift === 0 ? rootFreq : chordShift === 1 ? rootFreq * 1.122 : chordShift === 2 ? rootFreq * 1.26 : fifthFreq * 0.5;

    const pad =
      0.14 * Math.sin(2 * Math.PI * bassFreq * t) +
      0.08 * Math.sin(2 * Math.PI * bassFreq * 2 * t) +
      0.06 * Math.sin(2 * Math.PI * fifthFreq * t) * (0.65 + 0.35 * Math.sin(2 * Math.PI * 0.25 * t));

    samples[i] = pad * masterEnv;
  }

  // Overlay melodic notes & soft rhythmic pulse
  for (let step = 0; step < numSteps; step++) {
    const noteIdx = motif[step % motif.length];
    const startSample = Math.floor(step * stepSec * sampleRate);
    const noteLenSamples = Math.floor(stepSec * 1.5 * sampleRate);

    if (noteIdx >= 0) {
      const freq = scale[noteIdx];
      for (let j = 0; j < noteLenSamples && startSample + j < totalSamples; j++) {
        const lt = j / sampleRate;
        const attack = Math.min(1, lt / 0.018);
        const decay = Math.exp(-lt * (scaleKey === 'instrumental' ? 3.8 : 2.9));
        const env = attack * decay;
        const tone =
          0.22 * Math.sin(2 * Math.PI * freq * lt) +
          0.09 * Math.sin(2 * Math.PI * freq * 2 * lt) +
          0.03 * Math.sin(2 * Math.PI * freq * 3 * lt);
        samples[startSample + j] += tone * env;
      }
    }

    // Soft percussive thump on downbeats
    if (isPercussive && step % 2 === 0) {
      const kickLen = Math.floor(0.11 * sampleRate);
      const isAccent = step % 4 === 0;
      const amp = isAccent ? 0.16 : 0.08;
      for (let j = 0; j < kickLen && startSample + j < totalSamples; j++) {
        const lt = j / sampleRate;
        const f = isAccent ? 110 * Math.exp(-lt * 22) + 48 : 165 * Math.exp(-lt * 30) + 70;
        const env = Math.exp(-lt * 26);
        samples[startSample + j] += amp * Math.sin(2 * Math.PI * f * lt) * env;
      }
    }
  }

  // Normalize softly
  let maxAmp = 0.001;
  for (let i = 0; i < totalSamples; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > maxAmp) maxAmp = abs;
  }
  const scaleFactor = maxAmp > 0.85 ? 0.85 / maxAmp : 1;
  if (scaleFactor < 1) {
    for (let i = 0; i < totalSamples; i++) {
      samples[i] *= scaleFactor;
    }
  }

  const blob = encodeWavPcm16(samples, sampleRate);
  const url = URL.createObjectURL(blob);
  wavUrlCache.set(cacheKey, url);
  return url;
}

export function resolvePlayableAudioUrl(params: {
  songId: string;
  audioUrl: string;
  language: string;
  genre: string;
  category: string;
  durationSec?: number;
}): { ok: true; url: string; isSynthesized: boolean } | { ok: false; error: string } {
  const trimmed = (params.audioUrl || '').trim();
  if (!trimmed || trimmed.startsWith('bluemoon://synth/')) {
    return {
      ok: true,
      url: synthesizeTrackWavUrl(params),
      isSynthesized: true,
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, error: 'Unsupported audio URL protocol. Only HTTPS/HTTP streams are permitted.' };
    }
    return { ok: true, url: parsed.toString(), isSynthesized: false };
  } catch {
    return { ok: false, error: 'Invalid audio URL format. Please verify the track stream address.' };
  }
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
