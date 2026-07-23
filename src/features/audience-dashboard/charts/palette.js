// Dark-surface categorical steps from the dataviz skill's validated palette.
// Fixed order — never cycled or reassigned by rank.
export const CATEGORICAL = [
  '#3987e5', // blue
  '#008300', // green
  '#d55181', // magenta
  '#c98500', // yellow
  '#199e70', // aqua
  '#d95926', // orange
  '#9085e9', // violet
  '#e66767', // red
];

export const SEQUENTIAL = ['#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#256abf', '#184f95', '#0d366b'];

export const STATUS = {
  good: '#0ca30c',
  warning: '#fab219',
  serious: '#ec835a',
  critical: '#d03b3b',
};

export function colorFor(index) {
  return CATEGORICAL[index % CATEGORICAL.length];
}

export function sequentialFor(value, max) {
  if (max <= 0) return SEQUENTIAL[0];
  const idx = Math.min(Math.floor((value / max) * SEQUENTIAL.length), SEQUENTIAL.length - 1);
  return SEQUENTIAL[Math.max(idx, 0)];
}
