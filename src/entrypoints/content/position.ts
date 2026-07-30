export interface ViewportPoint {
  x: number;
  y: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export function actionPosition(
  point: ViewportPoint,
  viewport: ViewportSize = { width: window.innerWidth, height: window.innerHeight }
): { left: number; top: number } {
  const size = 42;
  const margin = 8;
  const left = Math.min(Math.max(margin, point.x - size / 2), Math.max(margin, viewport.width - size - margin));
  const top = Math.min(Math.max(margin, point.y + 6), Math.max(margin, viewport.height - size - margin));
  return { left, top };
}
