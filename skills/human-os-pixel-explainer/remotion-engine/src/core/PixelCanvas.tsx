import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cancelRender, continueRender, delayRender, staticFile } from 'remotion';
import { PixelBuf, upscaleIntegerInto } from './pixelCore';
import { SAFE_ZONE_270 } from './uiArchetypes';

export interface LoadedSprite {
  buf: PixelBuf;
  src: string;
}

export function useExternalSprite(src?: string): LoadedSprite | null {
  const [loaded, setLoaded] = useState<LoadedSprite | null>(null);
  const [handle] = useState<number | null>(() =>
    src ? delayRender(`Loading pixel sprite: ${src}`) : null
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
        cancelRender(new Error('Failed to create 2D context'));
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
      if (!cancelled) cancelRender(new Error(`Failed to load sprite: ${src}`));
    };
    img.src = src.startsWith('http') || src.startsWith('data:') ? src : staticFile(src);
    return () => {
      cancelled = true;
    };
  }, [src, handle]);

  return loaded;
}

export interface CorePixelCanvasProps {
  pixelMode?: 'hibit' | 'retro';
  frameKey: number;
  renderFrame: (screenBuf: PixelBuf, worldBuf: PixelBuf) => void;
  showSafeGuides?: boolean;
}

/**
 * Unified integer-grid canvas (`270x480` 4x -> `1080x1920`, or `180x320` 6x -> `1080x1920`).
 * Supplies BOTH `worldBuf` (for camera pan/zoom/shake) and `screenBuf` (final logical frame).
 */
export const CorePixelCanvas: React.FC<CorePixelCanvasProps> = ({
  pixelMode = 'hibit',
  frameKey,
  renderFrame,
  showSafeGuides = false,
}) => {
  const logicalW = pixelMode === 'retro' ? 180 : 270;
  const logicalH = pixelMode === 'retro' ? 320 : 480;
  const scale = pixelMode === 'retro' ? 6 : 4;
  const outW = 1080;
  const outH = 1920;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenBuf = useMemo(() => new PixelBuf(logicalW, logicalH), [logicalW, logicalH]);
  const worldBuf = useMemo(() => new PixelBuf(logicalW, logicalH), [logicalW, logicalH]);
  const outImageRef = useRef<ImageData | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    worldBuf.clear(0);
    screenBuf.clear(0);
    renderFrame(screenBuf, worldBuf);

    if (showSafeGuides) {
      screenBuf.rectOutline(
        SAFE_ZONE_270.x0,
        SAFE_ZONE_270.y0,
        SAFE_ZONE_270.w,
        SAFE_ZONE_270.h,
        '#ff4d6d'
      );
    }

    if (
      !outImageRef.current ||
      outImageRef.current.width !== outW ||
      outImageRef.current.height !== outH
    ) {
      outImageRef.current = ctx.createImageData(outW, outH);
    }
    const dst32 = new Uint32Array(outImageRef.current.data.buffer);
    upscaleIntegerInto(screenBuf, dst32, scale);
    ctx.putImageData(outImageRef.current, 0, 0);
  }, [frameKey, logicalW, logicalH, renderFrame, scale, screenBuf, showSafeGuides, worldBuf]);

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
