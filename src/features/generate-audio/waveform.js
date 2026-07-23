// Decodes a WAV blob into per-bar peak amplitudes (0..1), for drawing a static waveform.
export async function getWaveformPeaks(blob, barCount = 48) {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioContextClass();

  try {
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0);
    const blockSize = Math.floor(channelData.length / barCount);

    const peaks = new Array(barCount).fill(0);
    for (let i = 0; i < barCount; i++) {
      const start = i * blockSize;
      let max = 0;
      for (let j = 0; j < blockSize; j++) {
        const value = Math.abs(channelData[start + j]);
        if (value > max) max = value;
      }
      peaks[i] = max;
    }

    const loudest = Math.max(...peaks, 0.01);
    return peaks.map((p) => Math.max(0.08, p / loudest));
  } finally {
    audioCtx.close();
  }
}
