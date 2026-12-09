import React, { useState, useRef } from 'react';
import { LogOut, Clock, X, Check, Sparkles, AlertCircle, Camera, Trash2 } from 'lucide-react';
import { Dog, Checkin } from '../types';
import {
  getCurrentTimeString,
  formatTimeShort,
  calculateDuration,
  parseTimeToMinutes,
} from '../lib/dataService';

interface CheckoutModalProps {
  isOpen: boolean;
  dog: Dog | null;
  checkin: Checkin | null;
  onClose: () => void;
  onConfirm: (
    checkinId: string,
    horaSaida: string,
    observacaoDia: string,
    fotoBase64?: string
  ) => Promise<void>;
}

const QUICK_TAGS = [
  'Comeu ração 100%',
  'Brincou muito e descansou',
  'Medicamento administrado',
  'Banho/Tosa realizado',
  'Comportamento excelente',
  'Muito carinhoso hoje',
] as const;

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  dog,
  checkin,
  onClose,
  onConfirm,
}) => {
  const [horaSaida, setHoraSaida] = useState(() => getCurrentTimeString().substring(0, 5));
  const [selectedTags, setSelectedTags] = useState<Set<string>>(() => new Set());
  const [photoData, setPhotoData] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeError, setTimeError] = useState<string | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (checkin) {
      // Reconstrói seleção inicial a partir de observacao_dia persistida
      const initialTags = new Set<string>();
      if (checkin.observacao_dia) {
        const savedParts = checkin.observacao_dia
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);
        QUICK_TAGS.forEach((tag) => {
          if (savedParts.includes(tag) || checkin.observacao_dia?.includes(tag)) {
            initialTags.add(tag);
          }
        });
      }
      setSelectedTags(initialTags);
      setPhotoData(checkin.foto_base64);
      setHoraSaida(
        checkin.hora_saida
          ? formatTimeShort(checkin.hora_saida)
          : getCurrentTimeString().substring(0, 5)
      );
      setTimeError(null);
    }
  }, [checkin, isOpen]);

  const entryMinutes = checkin ? parseTimeToMinutes(formatTimeShort(checkin.hora_entrada)) : 0;
  const exitMinutes = horaSaida ? parseTimeToMinutes(horaSaida) : 0;
  const isExitBeforeEntry = Boolean(checkin && horaSaida && exitMinutes < entryMinutes);

  const duration =
    checkin && !isExitBeforeEntry
      ? calculateDuration(checkin.hora_entrada, `${horaSaida}:00`)
      : '';

  const handleExitTimeChange = (value: string) => {
    setHoraSaida(value);
    if (checkin && value && parseTimeToMinutes(value) < entryMinutes) {
      setTimeError(
        `A hora de saída (${value}) não pode ser anterior à entrada (${formatTimeShort(checkin.hora_entrada)}).`
      );
    } else {
      setTimeError(null);
    }
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) {
        next.delete(tag);
      } else {
        next.add(tag);
      }
      return next;
    });
  };

  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setPhotoData(reader.result);
      }
    };
    reader.readAsDataURL(file);
    // Limpa o valor para permitir nova captura consecutiva no mesmo input
    e.target.value = '';
  };

  const triggerCameraInput = () => {
    cameraInputRef.current?.click();
  };

  const performCheckout = async () => {
    if (!checkin) return;

    const entradaMin = parseTimeToMinutes(formatTimeShort(checkin.hora_entrada));
    const saidaMin = parseTimeToMinutes(horaSaida);

    if (!horaSaida || saidaMin < entradaMin) {
      setTimeError(
        `A hora de saída (${horaSaida || '--:--'}) não pode ser anterior à entrada (${formatTimeShort(checkin.hora_entrada)}).`
      );
      return;
    }

    const observacao_dia = QUICK_TAGS.filter((tag) => selectedTags.has(tag)).join(', ');

    setTimeError(null);
    setIsSubmitting(true);
    try {
      const fullExitTime = horaSaida.length === 5 ? `${horaSaida}:00` : horaSaida;
      await onConfirm(checkin.id, fullExitTime, observacao_dia, photoData);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !dog || !checkin) return null;

  const activeError =
    timeError ||
    (isExitBeforeEntry
      ? `A hora de saída (${horaSaida}) não pode ser anterior à entrada (${formatTimeShort(checkin.hora_entrada)}).`
      : null);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/90 p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#0d1c31] border-t border-slate-700 sm:border rounded-t-3xl sm:rounded-3xl p-5 mb-0 sm:mb-auto overflow-y-auto max-h-[90vh] shadow-2xl text-white"
      >
        {/* Handle visual mobile-native */}
        <div
          aria-hidden="true"
          className="w-12 h-1.5 rounded-full bg-slate-600 mx-auto mb-4"
        />

        {/* Header */}
        <div className="pb-4 mb-4 border-b border-slate-700">
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#fffe42] text-[#07101d] flex items-center justify-center font-black">
                <LogOut className="w-4 h-4 stroke-[2.5]" />
              </div>
              <span className="text-xs uppercase tracking-wider font-extrabold text-[#fffe42]">
                Confirmação de Check-out
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar check-out"
              className="p-2 rounded-full text-slate-300 hover:text-white bg-[#07101d] border border-slate-700 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-3 mt-1">
            <div className="w-12 h-12 rounded-2xl bg-[#fffe42] text-[#07101d] flex items-center justify-center font-black text-2xl">
              🐾
            </div>
            <div>
              <h3 id="checkout-modal-title" className="text-xl font-black tracking-tight text-white">
                {dog.nome}
              </h3>
              <p className="text-xs text-slate-300">
                Tutor(a): <span className="font-bold text-white">{dog.tutor_nome}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4">
          {/* Time summary card */}
          <div className="grid grid-cols-2 gap-3 p-3.5 bg-[#07101d] rounded-2xl border border-slate-700">
            <div>
              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                Entrada
              </span>
              <p className="text-base font-extrabold text-[#fffe42] flex items-center gap-1 mt-0.5">
                <Clock className="w-4 h-4 text-slate-300" />
                {formatTimeShort(checkin.hora_entrada)}
              </p>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                Saída (Agora)
              </label>
              <input
                type="time"
                value={horaSaida}
                aria-invalid={Boolean(activeError)}
                onChange={(e) => handleExitTimeChange(e.target.value)}
                className={`w-full text-base font-extrabold text-[#fffe42] bg-[#0d1c31] border-2 rounded-lg px-2 py-0.5 mt-0.5 focus:outline-none ${
                  activeError
                    ? 'border-red-400 focus:border-red-400'
                    : 'border-slate-700 focus:border-[#fffe42]'
                }`}
              />
            </div>

            {activeError && (
              <div
                role="alert"
                className="col-span-2 flex items-start gap-2 rounded-xl bg-red-950 border border-red-400 px-3 py-2 text-xs font-extrabold text-red-400"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
                <span>{activeError}</span>
              </div>
            )}

            <div className="col-span-2 pt-2 border-t border-slate-700 flex items-center justify-between">
              <span className="text-xs text-slate-200 font-bold">Tempo de permanência:</span>
              {activeError ? (
                <span className="px-2.5 py-1 rounded-full bg-red-950 border border-red-400 text-xs font-extrabold text-red-400">
                  Horário inválido
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-[#07101d] font-black text-xs">
                  {duration}
                </span>
              )}
            </div>
          </div>

          {/* Captura de Foto Nativa (Câmera) */}
          <div className="p-3.5 bg-[#07101d] rounded-2xl border border-slate-700">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              id="camera-input"
              onChange={handlePhotoCapture}
              className="hidden"
            />
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {photoData && (
                  <img
                    src={photoData}
                    alt={`Foto de saída de ${dog.nome}`}
                    className="w-16 h-16 rounded-lg object-cover border border-slate-600 flex-shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-white">Foto de Check-out</p>
                  <p className="text-[11px] text-slate-400">
                    {photoData ? 'Foto anexada ao registro.' : 'Opcional — registre o momento.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                {photoData && (
                  <button
                    type="button"
                    onClick={() => setPhotoData(undefined)}
                    aria-label="Remover foto"
                    className="p-2.5 rounded-xl bg-red-950 border border-red-500 text-red-400 active:scale-95 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={triggerCameraInput}
                  className="py-2.5 px-3.5 rounded-xl bg-[#fffe42] text-[#07101d] font-black text-xs flex items-center gap-1.5 active:scale-95 transition"
                >
                  <Camera className="w-4 h-4 stroke-[2.5]" />
                  <span>{photoData ? 'Refazer' : 'Tirar Foto'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Matriz de Seleção Múltipla de Tags Rápidas */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#fffe42]" />
                <span>Resumo do Dia (toque para selecionar)</span>
              </span>
              {selectedTags.size > 0 && (
                <span className="text-[11px] font-black text-[#fffe42]">
                  {selectedTags.size} selecionada{selectedTags.size > 1 ? 's' : ''}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {QUICK_TAGS.map((tag) => {
                const isSelected = selectedTags.has(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleTag(tag)}
                    className={`flex-1 min-w-[120px] py-3 px-2 rounded-xl text-xs font-bold border-2 active:scale-95 transition-all flex items-center justify-center gap-1.5 text-center ${
                      isSelected
                        ? 'bg-[#fffe42] text-[#07101d] border-[#fffe42]'
                        : 'bg-[#07101d] text-white border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3] flex-shrink-0" />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-1/3 py-3.5 rounded-2xl border-2 border-slate-700 bg-[#07101d] text-white font-bold text-sm hover:bg-slate-800 transition active:scale-95"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={performCheckout}
              disabled={isSubmitting || Boolean(activeError)}
              className="w-2/3 py-3.5 rounded-2xl bg-red-500 hover:bg-red-400 text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Check className="w-5 h-5 stroke-[3]" />
              <span>{isSubmitting ? 'Finalizando...' : 'Confirmar Saída'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
