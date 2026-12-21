import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Minus, Plus, RotateCcw } from 'lucide-react';

interface PhotoViewerModalProps {
  isOpen: boolean;
  imageUrl: string | null | undefined;
  title?: string;
  subtitle?: string;
  onClose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.5;
const ZOOM_STEP = 0.5;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getTouchDistance(t1: React.Touch, t2: React.Touch): number {
  return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
}

export const PhotoViewerModal: React.FC<PhotoViewerModalProps> = ({
  isOpen,
  imageUrl,
  title,
  subtitle,
  onClose,
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [baseSize, setBaseSize] = useState({ width: 320, height: 320 });

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });

  const pinchRef = useRef<{
    initialDistance: number;
    initialZoom: number;
  } | null>(null);

  const lastTapTimeRef = useRef<number>(0);

  const clampPan = useCallback(
    (nextX: number, nextY: number, targetZoom: number) => {
      if (targetZoom <= 1.001) return { x: 0, y: 0 };
      const maxX = Math.max(0, (baseSize.width * (targetZoom - 1)) / 2);
      const maxY = Math.max(0, (baseSize.height * (targetZoom - 1)) / 2);
      return {
        x: clamp(nextX, -maxX, maxX),
        y: clamp(nextY, -maxY, maxY),
      };
    },
    [baseSize]
  );

  const applyZoom = useCallback(
    (rawNextZoom: number) => {
      const nextZoom = clamp(Number(rawNextZoom.toFixed(2)), MIN_ZOOM, MAX_ZOOM);
      setZoom((prevZoom) => {
        if (nextZoom <= 1.001) {
          setOffset({ x: 0, y: 0 });
          return 1;
        }
        const ratio = nextZoom / prevZoom;
        setOffset((prev) => clampPan(prev.x * ratio, prev.y * ratio, nextZoom));
        return nextZoom;
      });
    },
    [clampPan]
  );

  const handleReset = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  // Reseta estado ao abrir ou trocar imagem
  useEffect(() => {
    if (!isOpen) return;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    dragRef.current.active = false;
    pinchRef.current = null;
    lastTapTimeRef.current = 0;
  }, [isOpen, imageUrl]);

  // Atalhos de teclado (ESC, +, -, 0)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        applyZoom(zoom + ZOOM_STEP);
      } else if (e.key === '-') {
        applyZoom(zoom - ZOOM_STEP);
      } else if (e.key === '0') {
        handleReset();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, applyZoom, zoom, handleReset]);

  const measureImage = () => {
    const el = imgRef.current;
    if (!el) return;
    // offsetWidth/offsetHeight ignoram CSS transform scale, retornando o tamanho base real em 1x
    if (el.offsetWidth > 0 && el.offsetHeight > 0) {
      setBaseSize({ width: el.offsetWidth, height: el.offsetHeight });
    }
  };

  const toggleDoubleTapZoom = () => {
    if (zoom > 1.05) {
      handleReset();
    } else {
      setZoom(DOUBLE_TAP_ZOOM);
      setOffset({ x: 0, y: 0 });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinchRef.current || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || pinchRef.current) return;
    if (dragRef.current.pointerId !== e.pointerId) return;

    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 8) {
      dragRef.current.moved = true;
    }

    if (zoom > 1) {
      setOffset(clampPan(dragRef.current.originX + dx, dragRef.current.originY + dy, zoom));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const wasTap = !dragRef.current.moved && !pinchRef.current;
    dragRef.current.active = false;
    dragRef.current.pointerId = null;

    if (wasTap) {
      const now = Date.now();
      if (now - lastTapTimeRef.current < 300) {
        lastTapTimeRef.current = 0;
        toggleDoubleTapZoom();
      } else {
        lastTapTimeRef.current = now;
      }
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
      lastTapTimeRef.current = 0;
      pinchRef.current = {
        initialDistance: getTouchDistance(e.touches[0], e.touches[1]),
        initialZoom: zoom,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 2 || !pinchRef.current) return;
    const currentDistance = getTouchDistance(e.touches[0], e.touches[1]);
    if (pinchRef.current.initialDistance <= 0) return;
    const scaleFactor = currentDistance / pinchRef.current.initialDistance;
    applyZoom(pinchRef.current.initialZoom * scaleFactor);
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    applyZoom(zoom + delta);
  };

  if (!isOpen || !imageUrl) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ? `Visualização de foto: ${title}` : 'Visualização ampliada da foto'}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="fixed inset-0 z-[75] flex flex-col bg-black/90 select-none"
    >
      {/* Barra Superior */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-[#0d1c31] border-b border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
      >
        <div className="min-w-0">
          <h4 className="text-sm sm:text-base font-black truncate text-slate-900 dark:text-white">
            {title || 'Foto do Pet'}
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {subtitle || 'Toque duplo para alternar zoom (1x / 2,5x)'}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar visualização"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition active:scale-95 flex-shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Área Central Interativa de Zoom & Pan */}
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
        className={`flex-1 relative overflow-hidden flex items-center justify-center touch-none p-4 ${
          zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
        }`}
      >
        <img
          ref={imgRef}
          src={imageUrl}
          alt={title || 'Foto ampliada'}
          draggable={false}
          onLoad={measureImage}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
          }}
          className="max-w-full max-h-[72vh] object-contain rounded-2xl shadow-2xl pointer-events-none select-none will-change-transform"
        />
      </div>

      {/* Barra Inferior de Controles de Zoom */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="px-4 py-3 pb-5 flex justify-center bg-white dark:bg-[#0d1c31] border-t border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
      >
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <button
            type="button"
            onClick={() => applyZoom(zoom - ZOOM_STEP)}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Diminuir zoom"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition active:scale-95 disabled:opacity-40"
          >
            <Minus className="w-4 h-4 stroke-[2.5]" />
          </button>

          <span
            aria-live="polite"
            className="min-w-[64px] text-center text-sm font-black tabular-nums text-slate-900 dark:text-white"
          >
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={() => applyZoom(zoom + ZOOM_STEP)}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Aumentar zoom"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition active:scale-95 disabled:opacity-40"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={zoom === 1 && offset.x === 0 && offset.y === 0}
            className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-xs inline-flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 transition active:scale-95 disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Resetar (1x)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
