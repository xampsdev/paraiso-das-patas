import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Camera,
  Image as ImageIcon,
  Trash2,
  Loader2,
  ZoomIn,
  Backpack,
  Sun,
  MoonStar,
  Check,
} from 'lucide-react';
import { Dog } from '../types';
import { DogAvatar } from './DogAvatar';
import { PhotoViewerModal } from './PhotoViewerModal';
import { compressBelongingsPhoto } from '../lib/imageUtils';

export interface CheckInConfirmPayload {
  is_hotel: boolean;
  foto_pertences_base64: string | null;
  observacao_dia: string | null;
}

interface CheckInModalProps {
  isOpen: boolean;
  dog: Dog | null;
  isSubmitting: boolean;
  onConfirm: (payload: CheckInConfirmPayload) => Promise<void> | void;
  onCancel: () => void;
}

export const CheckInModal: React.FC<CheckInModalProps> = ({
  isOpen,
  dog,
  isSubmitting,
  onConfirm,
  onCancel,
}) => {
  const [isHotel, setIsHotel] = useState(false);
  const [belongingsPhoto, setBelongingsPhoto] = useState<string | null>(null);
  const [observacaoDia, setObservacaoDia] = useState('');
  const [isCompressing, setIsCompressing] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isPhotoViewerOpen, setIsPhotoViewerOpen] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const resetLocalState = () => {
    setIsHotel(false);
    setBelongingsPhoto(null);
    setObservacaoDia('');
    setIsCompressing(false);
    setPhotoError(null);
    setIsPhotoViewerOpen(false);
  };

  useEffect(() => {
    if (isOpen) {
      resetLocalState();
    }
  }, [isOpen, dog?.id]);

  useEffect(() => {
    if (!isOpen || isPhotoViewerOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        resetLocalState();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, isPhotoViewerOpen, isSubmitting, onCancel]);

  const handleCancel = () => {
    if (isSubmitting) return;
    resetLocalState();
    onCancel();
  };

  const handleBelongingsFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Limpa o input para permitir recaptura/reseleção consecutiva
    e.target.value = '';
    if (!file) return;

    setPhotoError(null);
    setIsCompressing(true);
    try {
      const compressed = await compressBelongingsPhoto(file);
      setBelongingsPhoto(compressed);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao processar a foto dos pertences.';
      setPhotoError(msg);
    } finally {
      setIsCompressing(false);
    }
  };

  const handleSubmitConfirm = async () => {
    if (isSubmitting || isCompressing || !dog) return;
    await onConfirm({
      is_hotel: isHotel,
      foto_pertences_base64: isHotel ? belongingsPhoto : null,
      observacao_dia: isHotel ? observacaoDia.trim() || null : null,
    });
  };

  if (!isOpen || !dog) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkin-modal-title"
      onClick={handleCancel}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/90 p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#0d1c31] border-t border-slate-200 dark:border-slate-700 sm:border rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl text-slate-900 dark:text-white max-h-[92vh] overflow-y-auto space-y-4"
      >
        {/* Handle visual mobile */}
        <div
          aria-hidden="true"
          className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto"
        />

        {/* Cabeçalho com Avatar, Nome do Cão e Tutor */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3 min-w-0">
            <DogAvatar nome={dog.nome} foto={dog.foto_base64} size="md" />
            <div className="min-w-0">
              <h3
                id="checkin-modal-title"
                className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white truncate"
              >
                Confirmar entrada — {dog.nome}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Tutor(a):{' '}
                <strong className="text-slate-700 dark:text-slate-200">{dog.tutor_nome}</strong>
                {dog.raca ? ` • ${dog.raca}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCancel}
            disabled={isSubmitting}
            aria-label="Fechar confirmação de entrada"
            className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 transition flex-shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Seletor Segmentado: Creche vs Hotel */}
        <div className="space-y-1.5">
          <span className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
            Modalidade de Entrada
          </span>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              aria-pressed={!isHotel}
              disabled={isSubmitting}
              onClick={() => setIsHotel(false)}
              className={`min-h-[44px] px-3 py-2 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition active:scale-95 ${
                !isHotel
                  ? 'bg-[#142e53] text-white dark:bg-[#fffe42] dark:text-[#07101d] shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sun className="w-4 h-4 stroke-[2.5]" />
              <span>Creche</span>
            </button>

            <button
              type="button"
              aria-pressed={isHotel}
              disabled={isSubmitting}
              onClick={() => setIsHotel(true)}
              className={`min-h-[44px] px-3 py-2 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition active:scale-95 ${
                isHotel
                  ? 'bg-amber-500 text-slate-950 dark:bg-amber-400 dark:text-slate-950 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MoonStar className="w-4 h-4 stroke-[2.5]" />
              <span>Hotel</span>
            </button>
          </div>
        </div>

        {/* Seção Condicional de Pertences (Exibida quando Hotel estiver ativo) */}
        {isHotel && (
          <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-700/60 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 flex items-center justify-center flex-shrink-0">
                <Backpack className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-900 dark:text-white">
                  Registro de Pertences (Hotel)
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Fotografe bolsa, guia, ração e itens para conferência na saída
                </p>
              </div>
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleBelongingsFileSelect}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleBelongingsFileSelect}
              className="hidden"
            />

            {/* Pré-visualização da foto dos pertences */}
            {isCompressing ? (
              <div className="p-4 rounded-xl bg-white dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                <span>Otimizando foto dos pertences...</span>
              </div>
            ) : belongingsPhoto ? (
              <div className="rounded-xl bg-white dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 p-2.5 space-y-2">
                <button
                  type="button"
                  onClick={() => setIsPhotoViewerOpen(true)}
                  aria-label={`Ampliar foto dos pertences de ${dog.nome}`}
                  className="relative w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 block group focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <img
                    src={belongingsPhoto}
                    alt={`Pertences de ${dog.nome}`}
                    className="w-full max-h-48 object-cover"
                  />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-bold">
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Ampliar</span>
                  </span>
                </button>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    Foto pronta para conferência
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setBelongingsPhoto(null);
                      setPhotoError(null);
                    }}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-500 text-red-700 dark:text-red-400 font-bold text-xs hover:bg-red-100 dark:hover:bg-red-900 transition active:scale-95"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remover</span>
                  </button>
                </div>
              </div>
            ) : null}

            {/* Dois Botões Explícitos: Tirar Foto dos Pertences e Galeria */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isCompressing || isSubmitting}
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
              >
                <Camera className="w-4 h-4 stroke-[2.5]" />
                <span>{belongingsPhoto ? 'Refazer Foto' : 'Tirar Foto dos Pertences'}</span>
              </button>

              <button
                type="button"
                disabled={isCompressing || isSubmitting}
                onClick={() => galleryInputRef.current?.click()}
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-white dark:bg-[#0d1c31] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition active:scale-95 disabled:opacity-50"
              >
                <ImageIcon className="w-4 h-4" />
                <span>Galeria</span>
              </button>
            </div>

            {photoError && (
              <p
                role="alert"
                className="text-xs font-extrabold text-red-600 dark:text-red-400"
              >
                {photoError}
              </p>
            )}

            {/* Campo opcional de descrição curta dos pertences */}
            <div>
              <label
                htmlFor="hotel-belongings-notes"
                className="block text-xs font-extrabold text-slate-900 dark:text-white mb-1"
              >
                Descrição dos pertences{' '}
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  (opcional)
                </span>
              </label>
              <input
                id="hotel-belongings-notes"
                type="text"
                value={observacaoDia}
                onChange={(e) => setObservacaoDia(e.target.value)}
                disabled={isSubmitting}
                placeholder="Ex: bolsa azul, guia vermelha, 2 potes de ração"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 text-xs sm:text-sm font-semibold focus:outline-none focus:border-amber-500 dark:focus:border-amber-400"
              />
            </div>
          </div>
        )}

        {/* Botões de Confirmação NÃO / SIM */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleCancel}
            disabled={isSubmitting}
            className="flex-1 min-h-[44px] py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#07101d] text-slate-900 dark:text-white font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-800 transition active:scale-95 disabled:opacity-50"
          >
            NÃO
          </button>

          <button
            type="button"
            onClick={handleSubmitConfirm}
            disabled={isSubmitting || isCompressing}
            className="flex-1 min-h-[44px] py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#07101d] font-black text-sm shadow-md flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4 stroke-[3]" />
            )}
            <span>{isSubmitting ? 'Registrando...' : 'SIM'}</span>
          </button>
        </div>
      </div>

      {/* Visualizador com Zoom da Foto dos Pertences */}
      <PhotoViewerModal
        isOpen={isPhotoViewerOpen && Boolean(belongingsPhoto)}
        imageUrl={belongingsPhoto}
        title={`Pertences — ${dog.nome}`}
        subtitle={observacaoDia.trim() || 'Conferência de entrada (Hotel)'}
        onClose={() => setIsPhotoViewerOpen(false)}
      />
    </div>
  );
};
