import React, { useState, useMemo } from 'react';
import {
  Search,
  LogIn,
  LogOut,
  Clock,
  Plus,
  RefreshCw,
  Info,
  Download,
} from 'lucide-react';
import { Dog, Checkin, AttendanceStatus, FilterTab } from '../types';
import { calculateDuration, parseAlerts, DogAlertType } from '../lib/dataService';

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

interface DailyPanelProps {
  dogs: Dog[];
  todayCheckins: Checkin[];
  selectedDate: string;
  isToday: boolean;
  isLoading: boolean;
  onCheckinClick: (dogId: string) => Promise<void>;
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
  onCheckinClick,
  onCheckoutClick,
  onNewDogClick,
  onExportReport,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('todos');
  const [checkingInId, setCheckingInId] = useState<string | null>(null);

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
    const term = searchTerm.trim().toLowerCase();

    return dogsWithStatus.filter((item) => {
      if (activeTab === 'no_espaco' && item.status !== 'no_espaco') return false;
      if (activeTab === 'concluidos' && item.status !== 'concluido') return false;
      if (activeTab === 'ausentes' && item.status !== 'ausente') return false;

      if (term) {
        return item.dog.nome.toLowerCase().includes(term);
      }

      return true;
    });
  }, [dogsWithStatus, activeTab, searchTerm]);

  const handleFastCheckin = async (dogId: string) => {
    setCheckingInId(dogId);
    try {
      await onCheckinClick(dogId);
    } finally {
      setCheckingInId(null);
    }
  };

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
            placeholder="Buscar cão pelo nome..."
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

      {/* Operational Dogs List (Estritamente: Nome do cão, Tempo de Permanência e Botão de Ação) */}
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
          {filteredItems.map(({ dog, checkin, status, duration, alerts }) => {
            const isInside = status === 'no_espaco';
            const isFinished = status === 'concluido';
            const isAbsent = status === 'ausente';

            return (
              <article
                key={dog.id}
                className={`p-4 rounded-3xl bg-white dark:bg-[#0d1c31] border-2 transition-colors ${
                  isInside
                    ? 'border-emerald-500'
                    : isFinished
                    ? 'border-slate-300 dark:border-[#2a4a78]'
                    : 'border-slate-300 dark:border-[#1e3a63]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-xl font-black tracking-tight text-[#142e53] dark:text-white truncate">
                      {dog.nome}
                    </h4>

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

                <div className="mt-4">
                  {isAbsent && (
                    <button
                      onClick={() => handleFastCheckin(dog.id)}
                      disabled={checkingInId === dog.id}
                      className="w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#07101d] font-black text-base flex items-center justify-center gap-2 transition transform active:scale-95 disabled:opacity-50"
                    >
                      <LogIn className="w-5 h-5 stroke-[3]" />
                      <span>{checkingInId === dog.id ? 'Registrando...' : 'Entrada (Check-in)'}</span>
                    </button>
                  )}

                  {isInside && checkin && (
                    <button
                      onClick={() => onCheckoutClick(dog, checkin)}
                      className="w-full py-3.5 px-4 rounded-2xl bg-red-500 hover:bg-red-400 text-white font-black text-base flex items-center justify-center gap-2 transition transform active:scale-95"
                    >
                      <LogOut className="w-5 h-5 stroke-[3]" />
                      <span>Saída (Check-out)</span>
                    </button>
                  )}

                  {isFinished && checkin && (
                    <button
                      onClick={() => onCheckoutClick(dog, checkin)}
                      className="w-full py-3 px-4 rounded-2xl bg-[#142e53] dark:bg-[#fffe42] text-[#fffe42] dark:text-[#07101d] font-black text-sm flex items-center justify-center gap-2 transition transform active:scale-95"
                    >
                      <Clock className="w-4 h-4 stroke-[2.5]" />
                      <span>Ajustar Saída</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
