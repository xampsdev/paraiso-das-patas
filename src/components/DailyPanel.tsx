import React, { useState, useMemo } from 'react';
import { useSwipeable } from 'react-swipeable';
import {
  Search,
  LogIn,
  LogOut,
  Clock,
  Plus,
  RefreshCw,
  Info,
  Download,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Backpack,
} from 'lucide-react';
import { Dog, Checkin, AttendanceStatus, FilterTab } from '../types';
import {
  calculateDuration,
  parseAlerts,
  DogAlertType,
  normalizeSearchText,
} from '../lib/dataService';
import { DogAvatar } from './DogAvatar';
import { PhotoViewerModal } from './PhotoViewerModal';

const ALERT_BADGE_CONFIG: Record<DogAlertType, { label: string; className: string }> = {
  MEDICACAO: {
    label: 'MEDICAÇÃO',
    className: 'bg-red-600 text-white font-extrabold text-[10px] px-2 py-0.5 rounded-sm uppercase',
  },
  ATENCAO: {
    label: 'ATENÇÃO',
    className: 'bg-amber-400 text-zinc-950 font-extrabold text-[10px] px-2 py-0.5 rounded-sm uppercase',
  },
};

export function generateWhatsAppLink(dog: Dog, checkin: Checkin, duration: string): string {
  const digits = dog.telefone.replace(/\D/g, '');
  const phoneWithDDI = digits.startsWith('55') ? digits : `55${digits}`;
  const finalDuration = duration || calculateDuration(checkin.hora_entrada, checkin.hora_saida);
  const message = `Olá, ${dog.tutor_nome}! O ${dog.nome} acabou de encerrar as atividades. Brincou muito hoje e sua permanência foi de ${finalDuration}.`;
  return `https://wa.me/${phoneWithDDI}?text=${encodeURIComponent(message)}`;
}

function getSwipeTranslateClass(offsetX: number): string {
  if (offsetX >= 100) return 'translate-x-32';
  if (offsetX >= 75) return 'translate-x-24';
  if (offsetX >= 50) return 'translate-x-16';
  if (offsetX >= 25) return 'translate-x-8';
  if (offsetX > 6) return 'translate-x-3';
  if (offsetX <= -100) return '-translate-x-32';
  if (offsetX <= -75) return '-translate-x-24';
  if (offsetX <= -50) return '-translate-x-16';
  if (offsetX <= -25) return '-translate-x-8';
  if (offsetX < -6) return '-translate-x-3';
  return 'translate-x-0';
}

interface SwipeableDogCardProps {
  dog: Dog;
  checkin?: Checkin;
  status: AttendanceStatus;
  duration?: string;
  alerts: DogAlertType[];
  isCheckingIn: boolean;
  onSwipeCheckin: (dog: Dog) => void;
  onSwipeCheckout: (dog: Dog, checkin: Checkin) => void;
  onViewBelongings: (dog: Dog, checkin: Checkin) => void;
}

const SwipeableDogCard: React.FC<SwipeableDogCardProps> = ({
  dog,
  checkin,
  status,
  duration,
  alerts,
  isCheckingIn,
  onSwipeCheckin,
  onSwipeCheckout,
  onViewBelongings,
}) => {
  const [offsetX, setOffsetX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);

  const isInside = status === 'no_espaco';
  const isFinished = status === 'concluido';
  const isAbsent = status === 'ausente';

  const swipeHandlers = useSwipeable({
    delta: 50,
    preventScrollOnSwipe: true,
    trackMouse: true,
    onSwiping: ({ deltaX }) => {
      // Restringe direção visual conforme estado operacional do cão
      if (deltaX > 0 && isAbsent && !isCheckingIn) {
        setIsSwiping(true);
        setOffsetX(Math.min(deltaX, 130));
      } else if (deltaX < 0 && isInside && checkin) {
        setIsSwiping(true);
        setOffsetX(Math.max(deltaX, -130));
      } else {
        setOffsetX(0);
      }
    },
    onSwipedRight: () => {
      // Restaura translateX para 0 imediatamente antes de abrir o modal de confirmação
      setIsSwiping(false);
      setOffsetX(0);
      if (isAbsent && !isCheckingIn) {
        onSwipeCheckin(dog);
      }
    },
    onSwipedLeft: () => {
      setIsSwiping(false);
      setOffsetX(0);
      if (status === 'no_espaco' && checkin) {
        onSwipeCheckout(dog, checkin);
      }
    },
    onTouchEndOrOnMouseUp: () => {
      setIsSwiping(false);
      setOffsetX(0);
    },
  });

  const isSwipingRight = offsetX > 6;
  const isSwipingLeft = offsetX < -6;
  const translateClass = getSwipeTranslateClass(offsetX);

  return (
    <div className="relative overflow-hidden rounded-3xl select-none touch-pan-y">
      {/* Camada de Underlay revelada durante o gesto de deslizar */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 flex items-center justify-between px-6 rounded-3xl transition-colors ${
          isSwipingRight
            ? 'bg-emerald-500 text-[#07101d]'
            : isSwipingLeft
            ? 'bg-red-600 text-white'
            : 'bg-[#07101d] text-transparent'
        }`}
      >
        <div
          className={`flex items-center gap-2 font-black text-sm uppercase tracking-wider transition-opacity ${
            isSwipingRight ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <LogIn className="w-5 h-5 stroke-[3]" />
          <span>{isCheckingIn ? 'Registrando...' : 'Check-in'}</span>
        </div>

        <div
          className={`flex items-center gap-2 font-black text-sm uppercase tracking-wider transition-opacity ${
            isSwipingLeft ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span>Check-out</span>
          <LogOut className="w-5 h-5 stroke-[3]" />
        </div>
      </div>

      {/* Camada Principal do Card */}
      <article
        {...swipeHandlers}
        className={`relative z-10 p-4 rounded-3xl bg-white dark:bg-[#0d1c31] border-2 cursor-grab active:cursor-grabbing ${translateClass} ${
          isSwiping ? 'transition-transform duration-75 ease-out' : 'transition-transform duration-200 ease-out'
        } ${
          isInside
            ? 'border-emerald-500'
            : isFinished
            ? 'border-slate-300 dark:border-[#2a4a78]'
            : 'border-slate-300 dark:border-[#1e3a63]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <DogAvatar nome={dog.nome} foto={dog.foto_base64} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                <h4 className="text-xl font-black tracking-tight text-[#142e53] dark:text-white truncate">
                  {dog.nome}
                </h4>
                {checkin?.is_hotel === true && (
                  <span className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 font-bold text-xs px-2 py-0.5 rounded-full flex-shrink-0">
                    HOTEL
                  </span>
                )}
              </div>
              {dog.raca && (
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {dog.raca}
                </p>
              )}

              {alerts.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {alerts.map((alertType) => (
                    <span key={alertType} className={ALERT_BADGE_CONFIG[alertType].className}>
                      {ALERT_BADGE_CONFIG[alertType].label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-black flex-shrink-0 ${
              isInside
                ? 'bg-emerald-500 text-[#07101d]'
                : isFinished
                ? 'bg-slate-200 dark:bg-[#142e53] text-slate-900 dark:text-white'
                : 'bg-slate-100 dark:bg-[#07101d] text-slate-700 dark:text-white border border-slate-300 dark:border-[#1e3a63]'
            }`}
          >
            <Clock className="w-4 h-4 stroke-[2.5]" />
            <span>{duration || 'Aguardando'}</span>
          </div>
        </div>

        {/* Indicador gestual discreto e atalho de pertences (Hotel) */}
        <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] font-extrabold uppercase tracking-wider">
          {isAbsent && (
            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <span>{isCheckingIn ? 'Registrando entrada...' : 'Deslize para direita: Entrada'}</span>
              <ChevronRight className="w-4 h-4 stroke-[3]" />
            </span>
          )}

          {isInside && (
            <>
              {checkin?.foto_pertences_base64 ? (
                <button
                  type="button"
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onViewBelongings(dog, checkin);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 font-bold text-xs normal-case tracking-normal hover:bg-amber-200 dark:hover:bg-amber-900/60 transition active:scale-95"
                >
                  <Backpack className="w-3.5 h-3.5" />
                  <span>Ver pertences</span>
                </button>
              ) : (
                <span />
              )}
              <span className="flex items-center gap-1 text-red-600 dark:text-red-400 ml-auto">
                <ChevronLeft className="w-4 h-4 stroke-[3]" />
                <span>Deslize para esquerda: Saída</span>
              </span>
            </>
          )}

          {isFinished && checkin && (
            <div className="w-full">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Saída concluída</span>
                </span>
                {checkin.foto_pertences_base64 && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewBelongings(dog, checkin);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 font-bold text-xs normal-case tracking-normal hover:bg-amber-200 dark:hover:bg-amber-900/60 transition active:scale-95"
                  >
                    <Backpack className="w-3.5 h-3.5" />
                    <span>Ver pertences</span>
                  </button>
                )}
              </div>
              <a
                href={generateWhatsAppLink(dog, checkin, duration || '')}
                target="_blank"
                rel="noopener noreferrer"
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                className="bg-[#25D366] text-white font-bold text-xs py-2 px-4 rounded-xl flex items-center gap-2 active:scale-95 transition-transform w-full justify-center mt-2"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="w-4 h-4 fill-current flex-shrink-0"
                >
                  <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.46 0 .09 5.37.09 11.97c0 2.11.55 4.17 1.6 5.99L0 24l6.21-1.63a11.94 11.94 0 0 0 5.85 1.49h.01c6.6 0 11.97-5.37 11.97-11.97 0-3.2-1.25-6.2-3.52-8.41ZM12.07 21.84h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.22-3.68.97.98-3.59-.24-.37a9.89 9.89 0 0 1-1.52-5.28c0-5.47 4.45-9.92 9.93-9.92 2.65 0 5.14 1.03 7.01 2.91a9.86 9.86 0 0 1 2.9 7.02c0 5.47-4.46 9.92-9.96 9.92Zm5.44-7.43c-.3-.15-1.76-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
                </svg>
                <span>Avisar Tutor</span>
              </a>
            </div>
          )}
        </div>
      </article>
    </div>
  );
};

interface DailyPanelProps {
  dogs: Dog[];
  todayCheckins: Checkin[];
  selectedDate: string;
  isToday: boolean;
  isLoading: boolean;
  confirmingCheckInDogId?: string | null;
  onCheckinClick: (dog: Dog) => void;
  onCheckoutClick: (dog: Dog, checkin: Checkin) => void;
  onEditNotesClick?: (dog: Dog, checkin: Checkin) => void;
  onNewDogClick: () => void;
  onRefresh: () => void;
  onExportReport?: () => void;
}

export const DailyPanel: React.FC<DailyPanelProps> = ({
  dogs,
  todayCheckins,
  selectedDate,
  isToday,
  isLoading,
  confirmingCheckInDogId = null,
  onCheckinClick,
  onCheckoutClick,
  onNewDogClick,
  onExportReport,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('todos');
  const [belongingsViewer, setBelongingsViewer] = useState<{
    url: string;
    title: string;
    subtitle?: string;
  } | null>(null);

  const checkinByDogId = useMemo(() => {
    const map = new Map<string, Checkin>();
    for (const c of todayCheckins) {
      map.set(c.dog_id, c);
    }
    return map;
  }, [todayCheckins]);

  const dogsWithStatus = useMemo(() => {
    return dogs
      .filter((d) => d.ativo)
      .map((dog) => {
        const checkin = checkinByDogId.get(dog.id);
        let status: AttendanceStatus = 'ausente';
        let duration: string | undefined = undefined;

        if (checkin) {
          if (checkin.hora_saida) {
            status = 'concluido';
            duration = calculateDuration(checkin.hora_entrada, checkin.hora_saida);
          } else {
            status = 'no_espaco';
            duration = calculateDuration(checkin.hora_entrada, null);
          }
        }

        return {
          dog,
          checkin,
          status,
          duration,
          alerts: parseAlerts(dog.observacoes),
        };
      });
  }, [dogs, checkinByDogId]);

  const counts = useMemo(() => {
    let noEspaco = 0;
    let concluidos = 0;
    let ausentes = 0;

    dogsWithStatus.forEach((item) => {
      if (item.status === 'no_espaco') noEspaco++;
      else if (item.status === 'concluido') concluidos++;
      else ausentes++;
    });

    return {
      total: dogsWithStatus.length,
      noEspaco,
      concluidos,
      ausentes,
    };
  }, [dogsWithStatus]);

  const filteredItems = useMemo(() => {
    const normalizedTerm = normalizeSearchText(searchTerm);

    return dogsWithStatus.filter((item) => {
      if (activeTab === 'no_espaco' && item.status !== 'no_espaco') return false;
      if (activeTab === 'concluidos' && item.status !== 'concluido') return false;
      if (activeTab === 'ausentes' && item.status !== 'ausente') return false;

      if (normalizedTerm) {
        const nameMatch = normalizeSearchText(item.dog.nome).includes(normalizedTerm);
        const tutorMatch = normalizeSearchText(item.dog.tutor_nome).includes(normalizedTerm);
        const racaMatch = normalizeSearchText(item.dog.raca).includes(normalizedTerm);
        return nameMatch || tutorMatch || racaMatch;
      }

      return true;
    });
  }, [dogsWithStatus, activeTab, searchTerm]);

  return (
    <div className="space-y-4">
      {/* Top Quick Metrics Bar (Alto Contraste Sólido) */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        <button
          onClick={() => setActiveTab('todos')}
          className={`p-2.5 sm:p-3 rounded-2xl text-left transition transform active:scale-95 border-2 ${
            activeTab === 'todos'
              ? 'bg-[#142e53] text-white border-[#fffe42] shadow-md'
              : 'bg-white dark:bg-[#0d1c31] text-slate-900 dark:text-white border-slate-300 dark:border-[#1e3a63]'
          }`}
        >
          <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider block">
            Total
          </span>
          <p className="text-lg sm:text-2xl font-black mt-0.5">{counts.total}</p>
        </button>

        <button
          onClick={() => setActiveTab('no_espaco')}
          className={`p-2.5 sm:p-3 rounded-2xl text-left transition transform active:scale-95 border-2 ${
            activeTab === 'no_espaco'
              ? 'bg-emerald-500 text-[#07101d] border-white shadow-md'
              : 'bg-emerald-50 dark:bg-[#0d1c31] text-emerald-900 dark:text-emerald-400 border-emerald-500'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider block">
              No Espaço
            </span>
            <span
              className={`w-2 h-2 rounded-full ${
                activeTab === 'no_espaco' ? 'bg-[#07101d]' : 'bg-emerald-500'
              }`}
            />
          </div>
          <p className="text-lg sm:text-2xl font-black mt-0.5">{counts.noEspaco}</p>
        </button>

        <button
          onClick={() => setActiveTab('concluidos')}
          className={`p-2.5 sm:p-3 rounded-2xl text-left transition transform active:scale-95 border-2 ${
            activeTab === 'concluidos'
              ? 'bg-[#142e53] text-[#fffe42] border-[#fffe42] shadow-md'
              : 'bg-slate-100 dark:bg-[#0d1c31] text-slate-900 dark:text-white border-slate-300 dark:border-[#1e3a63]'
          }`}
        >
          <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider block">
            Concluídos
          </span>
          <p className="text-lg sm:text-2xl font-black mt-0.5">{counts.concluidos}</p>
        </button>

        <button
          onClick={() => setActiveTab('ausentes')}
          className={`p-2.5 sm:p-3 rounded-2xl text-left transition transform active:scale-95 border-2 ${
            activeTab === 'ausentes'
              ? 'bg-amber-500 text-[#07101d] border-white shadow-md'
              : 'bg-amber-50 dark:bg-[#0d1c31] text-amber-900 dark:text-amber-400 border-amber-500'
          }`}
        >
          <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider block">
            Ausentes
          </span>
          <p className="text-lg sm:text-2xl font-black mt-0.5">{counts.ausentes}</p>
        </button>
      </div>

      {/* Instant Search Bar & Export Shortcut */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500 dark:text-white">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome, raça ou tutor..."
            className="w-full pl-10 pr-9 py-3 rounded-2xl bg-white dark:bg-[#0d1c31] border-2 border-slate-300 dark:border-[#1e3a63] text-sm font-bold text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-300 focus:outline-none focus:border-[#142e53] dark:focus:border-[#fffe42] transition"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-600 dark:text-white font-black"
            >
              ✕
            </button>
          )}
        </div>

        {onExportReport && (
          <button
            onClick={onExportReport}
            className="py-3 px-3.5 rounded-2xl bg-white dark:bg-[#0d1c31] border-2 border-slate-300 dark:border-[#fffe42] text-[#142e53] dark:text-[#fffe42] font-black text-xs flex items-center gap-1.5 transition active:scale-95 flex-shrink-0"
            title="Exportar relatório diário (CSV, PDF, Texto, JSON)"
          >
            <Download className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden sm:inline">Relatório</span>
          </button>
        )}
      </div>

      {/* Filter Tabs (Sólidas) */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-200 dark:bg-[#0d1c31] border-2 border-slate-300 dark:border-[#1e3a63] rounded-2xl overflow-x-auto text-xs font-extrabold">
        <button
          onClick={() => setActiveTab('todos')}
          className={`flex-1 min-w-[70px] py-2 px-3 rounded-xl transition-all whitespace-nowrap text-center ${
            activeTab === 'todos'
              ? 'bg-[#142e53] dark:bg-[#fffe42] text-[#fffe42] dark:text-[#07101d]'
              : 'text-slate-700 dark:text-white'
          }`}
        >
          Todos ({counts.total})
        </button>

        <button
          onClick={() => setActiveTab('no_espaco')}
          className={`flex-1 min-w-[90px] py-2 px-3 rounded-xl transition-all whitespace-nowrap text-center flex items-center justify-center gap-1.5 ${
            activeTab === 'no_espaco'
              ? 'bg-emerald-500 text-[#07101d]'
              : 'text-slate-700 dark:text-white'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full inline-block ${
              activeTab === 'no_espaco' ? 'bg-[#07101d]' : 'bg-emerald-500'
            }`}
          />
          <span>No Espaço ({counts.noEspaco})</span>
        </button>

        <button
          onClick={() => setActiveTab('concluidos')}
          className={`flex-1 min-w-[90px] py-2 px-3 rounded-xl transition-all whitespace-nowrap text-center ${
            activeTab === 'concluidos'
              ? 'bg-[#142e53] dark:bg-[#fffe42] text-[#fffe42] dark:text-[#07101d]'
              : 'text-slate-700 dark:text-white'
          }`}
        >
          Concluídos ({counts.concluidos})
        </button>

        <button
          onClick={() => setActiveTab('ausentes')}
          className={`flex-1 min-w-[80px] py-2 px-3 rounded-xl transition-all whitespace-nowrap text-center ${
            activeTab === 'ausentes'
              ? 'bg-amber-500 text-[#07101d]'
              : 'text-slate-700 dark:text-white'
          }`}
        >
          Ausentes ({counts.ausentes})
        </button>
      </div>

      {/* Quick notice when viewing past date */}
      {!isToday && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-50 dark:bg-[#0d1c31] text-blue-900 dark:text-white text-xs font-extrabold border-2 border-blue-400 dark:border-[#fffe42]">
          <Info className="w-4 h-4 text-blue-600 dark:text-[#fffe42] flex-shrink-0" />
          <span>
            Visualizando presenças da data: <strong>{selectedDate}</strong>.
          </span>
        </div>
      )}

      {/* Operational Dogs List com Gestos Swipe-to-Action */}
      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center text-slate-600 dark:text-white">
          <RefreshCw className="w-8 h-8 animate-spin text-[#142e53] dark:text-[#fffe42] mb-2" />
          <p className="text-xs font-extrabold">Atualizando lista de presença...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-8 text-center bg-white dark:bg-[#0d1c31] rounded-3xl border-2 border-slate-300 dark:border-[#1e3a63]">
          <div className="w-14 h-14 mx-auto rounded-full bg-slate-100 dark:bg-[#142e53] flex items-center justify-center text-2xl mb-3">
            🐕
          </div>
          <h3 className="font-black text-slate-900 dark:text-white text-base">
            Nenhum cão encontrado
          </h3>
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-200 mt-1 max-w-xs mx-auto">
            {searchTerm
              ? `Nenhum resultado com "${searchTerm}".`
              : activeTab === 'no_espaco'
              ? 'Não há cães no espaço no momento.'
              : activeTab === 'concluidos'
              ? 'Nenhum cão concluiu a saída hoje.'
              : 'Nenhum cão cadastrado ainda.'}
          </p>
          {dogs.length === 0 && (
            <button
              onClick={onNewDogClick}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 text-[#07101d] font-black text-xs shadow active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Cadastrar Primeiro Cão</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map(({ dog, checkin, status, duration, alerts }) => (
            <SwipeableDogCard
              key={dog.id}
              dog={dog}
              checkin={checkin}
              status={status}
              duration={duration}
              alerts={alerts}
              isCheckingIn={confirmingCheckInDogId === dog.id}
              onSwipeCheckin={onCheckinClick}
              onSwipeCheckout={onCheckoutClick}
              onViewBelongings={(targetDog, targetCheckin) => {
                if (!targetCheckin.foto_pertences_base64) return;
                setBelongingsViewer({
                  url: targetCheckin.foto_pertences_base64,
                  title: `Pertences — ${targetDog.nome}`,
                  subtitle:
                    targetCheckin.observacao_dia ||
                    `Hospedagem (Hotel) • Tutor(a): ${targetDog.tutor_nome}`,
                });
              }}
            />
          ))}
        </div>
      )}

      <PhotoViewerModal
        isOpen={Boolean(belongingsViewer)}
        imageUrl={belongingsViewer?.url}
        title={belongingsViewer?.title}
        subtitle={belongingsViewer?.subtitle}
        onClose={() => setBelongingsViewer(null)}
      />
    </div>
  );
};
