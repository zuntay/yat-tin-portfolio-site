export function smoothScrollProgress(value: number) {
  const position = Math.max(0, Math.min(1, value));
  return position * position * (3 - 2 * position);
}

export function viewportAppearance(top: number, height: number) {
  return smoothScrollProgress((height - top) / (height * .24));
}
