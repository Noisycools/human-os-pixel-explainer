import { PixelBuf, clamp } from './pixelCore';

export interface CameraState {
  panX: number;
  panY: number;
  shakeX: number;
  shakeY: number;
  /** Integer or fractional logical zoom >= 1 (sampled nearest-neighbor into 270x480 logical grid!) */
  zoom: number;
  /** Focus point in logical coords when zooming (defaults to center 135, 220) */
  focusX: number;
  focusY: number;
}

export const DEFAULT_CAMERA: CameraState = {
  panX: 0,
  panY: 0,
  shakeX: 0,
  shakeY: 0,
  zoom: 1,
  focusX: 135,
  focusY: 220,
};

/**
 * Deterministic multi-frequency pixel-snapped screen shake.
 */
export function computeShake(
  frame: number,
  impactFrame: number,
  durationFrames: number,
  amplitudePx: number
): { shakeX: number; shakeY: number } {
  const age = frame - impactFrame;
  if (age < 0 || age >= durationFrames) return { shakeX: 0, shakeY: 0 };
  const decay = 1 - age / durationFrames;
  const amp = amplitudePx * decay;
  return {
    shakeX: Math.round(Math.sin(age * 2.7 + 0.4) * amp),
    shakeY: Math.round(Math.cos(age * 3.3 + 1.1) * amp * 0.75),
  };
}

/**
 * Hit-stop evaluator: freezes world/character animation for `holdFrames` (2-4 frames)
 * on impact while returning active delta for hit-flash & shake.
 */
export function evaluateHitStop(
  localFrame: number,
  hitFrames: readonly number[],
  holdFrames = 3
): { effectiveFrame: number; inHitStop: boolean; hitStopDelta: number } {
  let frozenTotal = 0;
  for (const hf of hitFrames) {
    if (localFrame >= hf && localFrame < hf + holdFrames) {
      return {
        effectiveFrame: Math.max(0, hf - frozenTotal),
        inHitStop: true,
        hitStopDelta: localFrame - hf,
      };
    }
    if (localFrame >= hf + holdFrames) {
      frozenTotal += holdFrames;
    }
  }
  return {
    effectiveFrame: Math.max(0, localFrame - frozenTotal),
    inHitStop: false,
    hitStopDelta: -1,
  };
}

/**
 * Applies pixel-exact camera pan, shake, and punch-in zoom from `worldBuf` -> `screenBuf`.
 * Because sampling happens strictly into the 270x480 logical PixelBuf before 4x upscale,
 * 1080x1920 output stays 100.0% exact 4x4 macro-pixel sharp with ZERO mixels or blur!
 */
export function applyCameraToScreen(
  worldBuf: PixelBuf,
  screenBuf: PixelBuf,
  cam: CameraState
): void {
  const W = screenBuf.w;
  const H = screenBuf.h;
  const zoom = Math.max(1, cam.zoom);
  const ox = Math.round(cam.panX + cam.shakeX);
  const oy = Math.round(cam.panY + cam.shakeY);

  if (zoom <= 1.001 && ox === 0 && oy === 0) {
    screenBuf.px.set(worldBuf.px);
    return;
  }

  const fx = clamp(cam.focusX, 0, W);
  const fy = clamp(cam.focusY, 0, H);
  const invZ = 1 / zoom;

  for (let y = 0; y < H; y++) {
    const sy = Math.round(fy + (y - fy) * invZ + oy);
    const clampedY = sy < 0 ? 0 : sy >= worldBuf.h ? worldBuf.h - 1 : sy;
    const srcRow = clampedY * worldBuf.w;
    const dstRow = y * W;
    for (let x = 0; x < W; x++) {
      const sx = Math.round(fx + (x - fx) * invZ + ox);
      const clampedX = sx < 0 ? 0 : sx >= worldBuf.w ? worldBuf.w - 1 : sx;
      screenBuf.px[dstRow + x] = worldBuf.px[srcRow + clampedX];
    }
  }
}
