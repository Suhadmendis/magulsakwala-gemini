import { GoogleGenAI } from '@google/genai';
import { pcmBase64ChunksToWavBlob } from './pcmToWav.js';

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GOOGLE_API_KEY });

// Long scripts pushed to the TTS model in one request fail/degrade past a
// certain size, so split into chunks under this length before generating.
const MAX_CHUNK_CHARS = 3000;

// Free-tier TTS quota is tight (as low as 3 requests/min) - a chunk that
// hits a rate limit gets retried with backoff instead of failing the whole
// generation outright.
const MAX_RETRIES = 3;
const DEFAULT_RETRY_DELAY_MS = 20000;

// A request that never resolves (dead connection, stuck server-side) fails
// cleanly after this long instead of hanging the UI forever.
const REQUEST_TIMEOUT_MS = 90000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryDelayMs(err) {
  const match = /retry in ([\d.]+)s/i.exec(err?.message ?? '');
  return match ? Math.ceil(parseFloat(match[1]) * 1000) + 1000 : DEFAULT_RETRY_DELAY_MS;
}

function isRateLimitError(err) {
  return err?.status === 429 || /RESOURCE_EXHAUSTED|429/i.test(err?.message ?? '');
}

// The preview TTS model occasionally returns finishReason "OTHER" with no
// further explanation - this is a transient model-side hiccup rather than a
// real content problem (unlike SAFETY), so it's worth a short retry.
function isTransientOtherError(err) {
  return /TTS request failed: OTHER/.test(err?.message ?? '');
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`TTS request timed out after ${ms / 1000}s`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function buildPrompt(text, settings) {
  const parts = [];
  if (settings.audioProfile.trim()) parts.push(settings.audioProfile.trim());
  if (settings.style !== 'Neutral') parts.push(`in a ${settings.style.toLowerCase()} style`);
  if (settings.pace !== 'Normal') parts.push(`at a ${settings.pace.toLowerCase()} pace`);
  if (settings.accent !== 'None') parts.push(`with a ${settings.accent} accent`);

  return parts.length ? `${parts.join(', ')}: ${text}` : text;
}

function splitIntoChunks(text, maxChars) {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const chunks = [];
  let current = '';

  for (const sentence of sentences) {
    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length > maxChars && current) {
      chunks.push(current);
      current = sentence;
    } else {
      current = candidate;
    }
  }
  if (current) chunks.push(current);

  return chunks;
}

async function generateSpeechChunk(text, settings) {
  const response = await withTimeout(
    ai.models.generateContent({
      model: 'gemini-2.5-flash-preview-tts',
      contents: [{ parts: [{ text: buildPrompt(text, settings) }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: settings.voice },
          },
        },
      },
    }),
    REQUEST_TIMEOUT_MS
  );

  const candidate = response.candidates?.[0];
  const inlineData = candidate?.content?.parts?.[0]?.inlineData;
  if (!inlineData?.data) {
    const reason = candidate?.finishReason || response.promptFeedback?.blockReason || 'no audio returned';
    throw new Error(`TTS request failed: ${reason}`);
  }

  return inlineData.data;
}

async function generateSpeechChunkWithRetry(text, settings) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await generateSpeechChunk(text, settings);
    } catch (err) {
      if (attempt >= MAX_RETRIES) throw err;
      if (isRateLimitError(err)) {
        await sleep(parseRetryDelayMs(err));
      } else if (isTransientOtherError(err)) {
        await sleep(3000);
      } else {
        throw err;
      }
    }
  }
}

export async function generateSpeech(text, settings, onProgress) {
  const chunks = splitIntoChunks(text, MAX_CHUNK_CHARS);

  const base64PcmChunks = [];
  for (let i = 0; i < chunks.length; i += 1) {
    onProgress?.(i, chunks.length);
    base64PcmChunks.push(await generateSpeechChunkWithRetry(chunks[i], settings));
  }
  onProgress?.(chunks.length, chunks.length);

  return pcmBase64ChunksToWavBlob(base64PcmChunks);
}

// Shared mm:ss formatter for audio playback UIs (GenerateAudioPanel and the
// lagna-videos AudioSection both need it).
export function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
