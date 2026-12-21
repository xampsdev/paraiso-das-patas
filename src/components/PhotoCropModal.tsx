import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Check, Minus, Plus, RotateCcw, Loader2, Move } from 'lucide-react';
import { renderCroppedAvatarDataUrl, AVATAR_SIZE, AVATAR_JPEG_QUALITY } from '../lib/imageUtils';

interface PhotoCropModalProps {
  isOpen: boolean;
  imageUrl: string | null;
  dogName?: string;
  onApply: (croppedDataUrl: string) => void;
  onCancel: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;
const ZOOM_STEP = 0.2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getTouchDistance(t1: React.Touch, t2: React.Touch): number {
  return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
}

export const PhotoCropModal: React.FC<PhotoCropModalProps> = ({
  isOpen,
  imageUrl,
  dogName,
  onApply,
  onCancel,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [viewportSize, setViewportSize] = useState(280);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isLoaded, setIsLoaded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const pinchRef = useRef<{
    initialDistance: number;
    initialZoom: number;
  } | null>(null);

  const clampOffset = useCallback(
    (
      nextX: number,
      nextY: number,
      targetZoom: number,
      vSize: number,
      nat: { width: number; height: number } | null
    ) => {
      if (!nat || vSize <= 0) return { x: 0, y: 0 };
      const baseScale = Math.max(vSize / nat.width, vSize / nat.height);
      const dispW = nat.width * baseScale * targetZoom;
      const dispH = nat.height * baseScale * targetZoom;
      const maxX = Math.max(0, (dispW - vSize) / 2);
      const maxY = Math.max(0, (dispH - vSize) / 2);
      return {
        x: clamp(nextX, -maxX, maxX),
        y: clamp(nextY, -maxY, maxY),
      };
    },
    []
  );

  // Reinicia estado ao abrir com nova imagem
  useEffect(() => {
    if (!isOpen || !imageUrl) return;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setNaturalSize(null);
    setIsLoaded(false);
    setErrorMsg(null);
    setIsExporting(false);
    dragRef.current.active = false;
    pinchRef.current = null;
  }, [isOpen, imageUrl]);

  // Mede o container quadrado de recorte responsivamente
  useEffect(() => {
    if (!isOpen) return;
    const node = viewportRef.current;
    if (!node) return;

    const updateSize = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0) {
        setViewportSize(rect.width);
      }
    };

    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => updateSize());
      observer.observe(node);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [isOpen]);

  // Re-clampa deslocamento se viewport ou zoom mudarem
  useEffect(() => {
    if (!naturalSize) return;
    setOffset((prev) => clampOffset(prev.x, prev.y, zoom, viewportSize, naturalSize));
  }, [viewportSize, naturalSize, zoom, clampOffset]);

  // Tecla ESC cancela o recorte
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  const applyZoomChange = useCallback(
    (rawNextZoom: number) => {
      const nextZoom = clamp(Number(rawNextZoom.toFixed(2)), MIN_ZOOM, MAX_ZOOM);
      setZoom((prevZoom) => {
        if (prevZoom === nextZoom) return prevZoom;
        const ratio = nextZoom / prevZoom;
        setOffset((prevOffset) =>
          clampOffset(prevOffset.x * ratio, prevOffset.y * ratio, nextZoom, viewportSize, naturalSize)
        );
        return nextZoom;
      });
    },
    [clampOffset, viewportSize, naturalSize]
  );

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) {
      setErrorMsg('Não foi possível identificar as dimensões da imagem.');
      return;
    }
    setNaturalSize({ width: w, height: h });
    setIsLoaded(true);
    setErrorMsg(null);
  };

  const handleImageError = () => {
    setErrorMsg('Não foi possível carregar a imagem selecionada. Tente outro arquivo.');
    setIsLoaded(false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isLoaded || pinchRef.current || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || pinchRef.current) return;
    if (dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(
      clampOffset(
        dragRef.current.originX + dx,
        dragRef.current.originY + dy,
        zoom,
        viewportSize,
        naturalSize
      )
    );
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId === e.pointerId) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isLoaded) return;
    if (e.touches.length === 2) {
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
      pinchRef.current = {
        initialDistance: getTouchDistance(e.touches[0], e.touches[1]),
        initialZoom: zoom,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isLoaded || e.touches.length !== 2 || !pinchRef.current) return;
    const currentDistance = getTouchDistance(e.touches[0], e.touches[1]);
    if (pinchRef.current.initialDistance <= 0) return;
    const scaleFactor = currentDistance / pinchRef.current.initialDistance;
    applyZoomChange(pinchRef.current.initialZoom * scaleFactor);
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!isLoaded) return;
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    applyZoomChange(zoom + delta);
  };

  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleApply = () => {
    if (!imgRef.current || !isLoaded || !naturalSize) return;
    setIsExporting(true);
    setErrorMsg(null);
    try {
      const dataUrl = renderCroppedAvatarDataUrl({
        image: imgRef.current,
        viewportSize,
        zoom,
        offsetX: offset.x,
        offsetY: offset.y,
        outputSize: AVATAR_SIZE,
        quality: AVATAR_JPEG_QUALITY,
      });
      onApply(dataUrl);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao recortar a imagem.';
      setErrorMsg(msg);
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen || !imageUrl) return null;

  const baseScale = naturalSize
    ? Math.max(viewportSize / naturalSize.width, viewportSize / naturalSize.height)
    : 1;
  const baseWidth = naturalSize ? naturalSize.width * baseScale : viewportSize;
  const baseHeight = naturalSize ? naturalSize.height * baseScale : viewportSize;
  const isModified = zoom > 1.001 || Math.abs(offset.x) > 1 || Math.abs(offset.y) > 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-crop-title"
      onClick={(e) => {
        e.stopPropagation();
        onCancel();
      }}
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/90 p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#0d1c31] border-t border-slate-200 dark:border-slate-700 sm:border rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl text-slate-900 dark:text-white space-y-4 max-h-[94vh] overflow-y-auto"
      >
        {/* Handle visual mobile */}
        <div
          aria-hidden="true"
          className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto"
        />

        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-700">
          <div className="min-w-0">
            <h3
              id="photo-crop-title"
              className="text-base font-black tracking-tight text-slate-900 dark:text-white truncate"
            >
              Enquadrar Foto{dogName ? ` — ${dogName}` : ''}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Arraste para centralizar e use o zoom para ajustar
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancelar recorte"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Área de Recorte Quadrada com Guia Circular */}
        <div className="space-y-2">
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onWheel={handleWheel}
            className="relative w-full aspect-square overflow-hidden touch-none select-none rounded-2xl bg-slate-950 border-2 border-slate-200 dark:border-slate-700 cursor-grab active:cursor-grabbing"
          >
            {!isLoaded && !errorMsg && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-300 z-10">
                <Loader2 className="w-7 h-7 animate-spin text-[#fffe42]" />
                <span className="text-xs font-bold">Carregando imagem...</span>
              </div>
            )}

            <img
              ref={imgRef}
              src={imageUrl}
              alt="Pré-visualização para recorte"
              onLoad={handleImageLoad}
              onError={handleImageError}
              draggable={false}
              style={{
                width: `${baseWidth}px`,
                height: `${baseHeight}px`,
                transform: `translate3d(${offset.x}px, ${offset.y}px, 0) translate(-50%, -50%) scale(${zoom})`,
              }}
              className={`absolute left-1/2 top-1/2 max-w-none max-h-none select-none pointer-events-none transition-opacity duration-150 ${
                isLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Máscara / Guia Circular Sobreposta */}
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <defs>
                <mask id="dog-avatar-crop-mask">
                  <rect width="100" height="100" fill="white" />
                  <circle cx="50" cy="50" r="47" fill="black" />
                </mask>
              </defs>
              <rect
                width="100"
                height="100"
                fill="rgba(7, 16, 29, 0.56)"
                mask="url(#dog-avatar-crop-mask)"
              />
              <circle
                cx="50"
                cy="50"
                r="47"
                fill="none"
                stroke="rgba(255, 255, 255, 0.9)"
                strokeWidth="0.8"
                strokeDasharray="3 2"
              />
            </svg>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Move className="w-3.5 h-3.5" />
              Arraste ou faça pinça com 2 dedos
            </span>
            <span className="font-extrabold text-slate-700 dark:text-slate-200">
              {Math.round(zoom * 100)}%
            </span>
          </div>
        </div>

        {/* Controles de Zoom */}
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 space-y-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => applyZoomChange(zoom - ZOOM_STEP)}
              disabled={!isLoaded || zoom <= MIN_ZOOM}
              aria-label="Diminuir zoom"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-[#0d1c31] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition active:scale-95 disabled:opacity-40"
            >
              <Minus className="w-4 h-4 stroke-[2.5]" />
            </button>

            <input
              type="range"
              aria-label="Nível de zoom da foto"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.05}
              value={zoom}
              disabled={!isLoaded}
              onChange={(e) => applyZoomChange(Number.parseFloat(e.target.value))}
              className="flex-1 h-2 rounded-lg accent-[#142e53] dark:accent-[#fffe42] cursor-pointer"
            />

            <button
              type="button"
              onClick={() => applyZoomChange(zoom + ZOOM_STEP)}
              disabled={!isLoaded || zoom >= MAX_ZOOM}
              aria-label="Aumentar zoom"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-[#0d1c31] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition active:scale-95 disabled:opacity-40"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>

          {isModified && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Centralizar novamente</span>
              </button>
            </div>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-500 text-xs font-extrabold text-red-700 dark:text-red-400"
          >
            {errorMsg}
          </div>
        )}

        {/* Botões de Ação */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={isExporting}
            className="flex-1 min-h-[44px] py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#07101d] text-slate-900 dark:text-white font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-800 transition active:scale-95"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleApply}
            disabled={!isLoaded || isExporting}
            className="flex-1 min-h-[44px] py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#07101d] font-black text-sm shadow-md flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4 stroke-[3]" />
            )}
            <span>{isExporting ? 'Aplicando...' : 'Aplicar Foto'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
