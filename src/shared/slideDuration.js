export const SHORT_MAX_DURATION_SECONDS = 58;

function wordCount(text) {
  const trimmed = (text ?? '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * Estimates each slide's screen time as words/3 + 2 seconds, then scales all
 * slides down proportionally if their sum would exceed maxDurationSeconds.
 * @param {string[]} texts
 * @param {number} [maxDurationSeconds]
 * @returns {{ durations: number[], total: number, rawTotal: number, scale: number }}
 */
export function computeSlideDurations(texts, maxDurationSeconds = SHORT_MAX_DURATION_SECONDS) {
  const rawDurations = texts.map((text) => wordCount(text) / 3 + 5);
  const rawTotal = rawDurations.reduce((sum, d) => sum + d, 0);
  const scale = rawTotal > maxDurationSeconds ? maxDurationSeconds / rawTotal : 1;
  const durations = rawDurations.map((d) => d * scale);
  const total = rawTotal * scale;
  return { durations, total, rawTotal, scale };
}
