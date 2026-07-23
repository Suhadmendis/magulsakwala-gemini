// Gemini TTS returns raw 16-bit PCM, mono, 24kHz, base64-encoded.
// The <audio> element can't play raw PCM, so wrap it in a WAV header.
//
// For long scripts split into multiple TTS requests: splice the raw PCM
// chunks together first, then wrap once — concatenating separate WAV files
// (each with their own header) would corrupt playback.
export function pcmBase64ChunksToWavBlob(base64PcmChunks, sampleRate = 24000) {
  const chunks = base64PcmChunks.map(base64ToBytes);
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const pcmBytes = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    pcmBytes.set(chunk, offset);
    offset += chunk.length;
  }
  return pcmBytesToWavBlob(pcmBytes, sampleRate);
}

function pcmBytesToWavBlob(pcmBytes, sampleRate) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = pcmBytes.length;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  new Uint8Array(buffer, 44).set(pcmBytes);

  return new Blob([buffer], { type: 'audio/wav' });
}

function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function writeString(view, offset, str) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}
