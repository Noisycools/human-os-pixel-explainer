import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cancelRender, continueRender, delayRender, staticFile } from 'remotion';
import { PixelBuf, upscaleIntegerInto } from '../pixel/pixelCore';

export interface LoadedSpriteSheet {
  buf: PixelBuf;
  src: string;
}

/**
 * Deterministic external PNG sprite-sheet loader using Remotion delayRender/continueRender.
 * Returns null immediately when no external sprite sheet URL is configured.
 */
export function useSpriteSheetOverride(
  src?: string
): LoadedSpriteSheet | null {
  const [loaded, setLoaded] = useState<LoadedSpriteSheet | null>(null);
  const [handle] = useState<number | null>(() =>
    src ? delayRender(`Loading pixel sprite sheet: ${src}`) : null
  );

  useEffect(() => {
    if (!src || handle === null) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d');
      if (!ctx) {
        cancelRender(new Error('Failed to create 2D context for sprite sheet'));
        return;
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      const buf = new PixelBuf(c.width, c.height);
      buf.px.set(new Uint32Array(data.data.buffer));
      setLoaded({ buf, src });
      continueRender(handle);
    };
    img.onerror = () => {
      if (!cancelled) {
        cancelRender(new Error(`Failed to load sprite sheet: ${src}`));
      }
    };
    img.src = src.startsWith('http') || src.startsWith('data:') ? src : staticFile(src);

    return () => {
      cancelled = true;
    };
  }, [src, handle]);

  return loaded;
}

export interface PixelCanvasProps {
  pixelMode: 'hibit' | 'retro';
  renderFrame: (buf: PixelBuf) => void;
  frameKey: number;
  showSafeGuides?: boolean;
}

/**
 * Unified integer-grid <PixelCanvas> for 1080x1920 Remotion output.
 * - hibit: 270x480 logical grid -> exact 4x4 integer block upscale to 1080x1920
 * - retro: 180x320 logical grid -> exact 6x6 integer block upscale to 1080x1920
 */
export const PixelCanvas: React.FC<PixelCanvasProps> = ({
  pixelMode,
  renderFrame,
  frameKey,
  showSafeGuides = false,
}) => {
  const logicalW = pixelMode === 'retro' ? 180 : 270;
  const logicalH = pixelMode === 'retro' ? 320 : 480;
  const scale = pixelMode === 'retro' ? 6 : 4;
  const outW = 1080;
  const outH = 1920;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const buf = useMemo(() => new PixelBuf(logicalW, logicalH), [logicalW, logicalH]);
  const outImageRef = useRef<ImageData | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    buf.clear(0);
    renderFrame(buf);

    // Optional debug 9:16 mobile safe-zone overlay (top>=14%, bottom>=22%, right>=15%, left>=5%)
    if (showSafeGuides) {
      const sx0 = Math.round(logicalW * 0.05);
      const sx1 = Math.round(logicalW * 0.85);
      const sy0 = Math.round(logicalH * 0.14);
      const sy1 = Math.round(logicalH * 0.78);
      buf.rectOutline(sx0, sy0, sx1 - sx0, sy1 - sy0, '#ff4d6d');
    }

    if (
      !outImageRef.current ||
      outImageRef.current.width !== outW ||
      outImageRef.current.height !== outH
    ) {
      outImageRef.current = ctx.createImageData(outW, outH);
    }
    const dst32 = new Uint32Array(outImageRef.current.data.buffer);
    upscaleIntegerInto(buf, dst32, scale);
    ctx.putImageData(outImageRef.current, 0, 0);
  }, [buf, frameKey, logicalW, logicalH, renderFrame, scale, showSafeGuides]);

  return (
    <canvas
      ref={canvasRef}
      width={outW}
      height={outH}
      style={{
        width: outW,
        height: outH,
        display: 'block',
        imageRendering: 'pixelated',
      }}
    />
  );
};
