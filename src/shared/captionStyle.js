const BASE_CHARS = 18;
const MIN_SCALE = 0.55;
const MAX_SCALE = 1.35;

export function computeAutoFontSize(baseFontSize, text) {
  const length = (text ?? '').trim().length || 1;
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, BASE_CHARS / length));
  return Math.round(baseFontSize * scale);
}
