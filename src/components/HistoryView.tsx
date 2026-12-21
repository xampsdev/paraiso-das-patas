import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  ChevronLeft,
  ChevronRight,
  FileText,
  User,
  Trash2,
  Edit2,
  Download,
  X,
  Backpack,
} from 'lucide-react';
import { Checkin, Dog } from '../types';
import {
  formatTimeShort,
  calculateDuration,
  getTodayDateString,
  shiftLocalDateString,
  fetchLast7DaysAttendance,
  fetchRecentCheckins,
  DailyAttendanceStat,
} from '../lib/dataService';
import { AttendanceChart7Days } from './AttendanceChart7Days';
import { HeatmapAnalytics } from './HeatmapAnalytics';
import { ReportExportModal } from './ReportExportModal';
import { ConfirmModal } from './ConfirmModal';
import { DogAvatar } from './DogAvatar';
import { PhotoViewerModal } from './PhotoViewerModal';

interface HistoryViewProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  checkins: Checkin[];
  dogs: Dog[];
  isLoading: boolean;
  onEditCheckin: (dog: Dog, checkin: Checkin) => void;
  onDeleteCheckin: (checkinId: string) => Promise<void>;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  isOpen,
  onClose,
  selectedDate,
  onDateChange,
  checkins,
  dogs,
  isLoading,
  onEditCheckin,
  onDeleteCheckin,
}) => {
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [stats7Days, setStats7Days] = useState<DailyAttendanceStat[]>([]);
  const [recentCheckins, setRecentCheckins] = useState<Checkin[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; dogName: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [belongingsViewer, setBelongingsViewer] = useState<{
    url: string;
    title: string;
    subtitle?: string;
  } | null>(null);

  const todayStr = getTodayDateString();
  const yesterdayStr = shiftLocalDateString(todayStr, -1);

  const load7DaysStats = useCallback(async () => {
    setIsLoadingStats(true);
    try {
      const [statsData, recentData] = await Promise.all([
        fetchLast7DaysAttendance(),
        fetchRecentCheckins(7),
      ]);
      setStats7Days(statsData);
      setRecentCheckins(recentData);
    } catch (err) {
      console.warn('Erro ao carregar estatísticas de 7 dias:', err);
    } finally {
      setIsLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      load7DaysStats();
    }
  }, [isOpen, load7DaysStats, checkins]);

  if (!isOpen) return null;

  const dogMap = new Map<string, Dog>();
  dogs.forEach((d) => dogMap.set(d.id, d));

  const changeDateByDays = (days: number) => {
    onDateChange(shiftLocalDateString(selectedDate, days));
  };

  const total = checkins.length;
  const inside = checkins.filter((c) => !c.hora_saida).length;
  const completed = checkins.filter((c) => Boolean(c.hora_saida)).length;

  const formatDateDisplay = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-sheet-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/90 p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#0d1c31] border-t border-slate-200 dark:border-slate-700 sm:border rounded-t-3xl sm:rounded-3xl p-5 mb-0 sm:mb-auto overflow-y-auto max-h-[90vh] shadow-2xl text-slate-900 dark:text-white space-y-4"
      >
        {/* Handle visual mobile-native */}
        <div
          aria-hidden="true"
          className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto"
        />

        {/* Sheet Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#fffe42] text-[#07101d] flex items-center justify-center font-black">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 id="history-sheet-title" className="font-black text-base text-slate-900 dark:text-white">
                Histórico de Presenças
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatDateDisplay(selectedDate)}
                {selectedDate === todayStr ? ' (Hoje)' : selectedDate === yesterdayStr ? ' (Ontem)' : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsExportModalOpen(true)}
              className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#fffe42] text-[#07101d] font-black text-xs hover:bg-yellow-300 transition active:scale-95"
              title="Exportar relatório (CSV, PDF, Texto, JSON)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Relatório</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar histórico"
              className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Date Selector Navigation Bar */}
        <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 p-1.5 rounded-2xl">
          <button
            type="button"
            onClick={() => changeDateByDays(-1)}
            className="p-2 rounded-xl bg-white dark:bg-[#0d1c31] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 transition active:scale-95"
            title="Dia anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-bold text-xs sm:text-sm px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-[#142e53] dark:focus:border-[#fffe42]"
            />
            {selectedDate !== todayStr && (
              <button
                type="button"
                onClick={() => onDateChange(todayStr)}
                className="px-2.5 py-1.5 rounded-xl bg-[#fffe42] text-[#07101d] font-black text-xs hover:bg-yellow-300 transition"
              >
                Hoje
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => changeDateByDays(1)}
            disabled={selectedDate >= todayStr}
            className="p-2 rounded-xl bg-white dark:bg-[#0d1c31] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 transition active:scale-95 disabled:opacity-30 disabled:pointer-events-none"
            title="Próximo dia"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Gráfico Recharts de Frequência dos Últimos 7 Dias */}
        <AttendanceChart7Days
          stats={stats7Days}
          selectedDate={selectedDate}
          onSelectDate={onDateChange}
          isLoading={isLoadingStats}
        />

        {/* Mapa de Calor Horário do Pátio (07h às 18h x Últimos 7 dias) */}
        <HeatmapAnalytics
          checkins={recentCheckins}
          days={7}
          selectedDate={selectedDate}
          onSelectDate={onDateChange}
          isLoading={isLoadingStats}
        />

        {/* Daily Metrics */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-3 bg-slate-50 dark:bg-[#07101d] rounded-2xl border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total</span>
            <p className="text-xl font-black text-[#142e53] dark:text-[#fffe42] mt-0.5">{total}</p>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-[#07101d] rounded-2xl border border-emerald-500">
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">No Espaço</span>
            <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{inside}</p>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-[#07101d] rounded-2xl border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Concluídos</span>
            <p className="text-xl font-black text-slate-900 dark:text-white mt-0.5">{completed}</p>
          </div>
        </div>

        {/* Checkins List */}
        {isLoading ? (
          <div className="py-10 text-center text-slate-500 dark:text-slate-400">
            <p className="text-xs font-extrabold">Carregando histórico do dia...</p>
          </div>
        ) : checkins.length === 0 ? (
          <div className="p-6 text-center bg-slate-50 dark:bg-[#07101d] rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="w-12 h-12 mx-auto rounded-full bg-slate-200 dark:bg-[#0d1c31] flex items-center justify-center text-xl mb-2">
              📅
            </div>
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">Sem presenças nesta data</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Nenhum check-in registrado em {formatDateDisplay(selectedDate)}.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {checkins.map((item) => {
              const dog = item.dog || dogMap.get(item.dog_id);
              const dogName = dog?.nome || 'Cão';
              const tutor = dog?.tutor_nome || 'Tutor';
              const duration = calculateDuration(item.hora_entrada, item.hora_saida);
              const isCompleted = Boolean(item.hora_saida);

              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <DogAvatar nome={dogName} foto={dog?.foto_base64} size="sm" />
                      <div className="min-w-0">
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                          <span className="truncate">{dogName}</span>
                          {item.is_hotel === true && (
                            <span className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 font-bold text-xs px-2 py-0.5 rounded-full flex-shrink-0">
                              HOTEL
                            </span>
                          )}
                          {isCompleted ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-sm bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-white font-bold flex-shrink-0">
                              Concluído
                            </span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-sm bg-emerald-500 text-[#07101d] font-extrabold flex-shrink-0">
                              No Espaço
                            </span>
                          )}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium mt-0.5 truncate">
                          <User className="w-3 h-3 text-slate-400 flex-shrink-0" />
                          <span className="truncate">{tutor}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <div className="flex items-center justify-end gap-1 text-xs font-black text-slate-900 dark:text-white">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{formatTimeShort(item.hora_entrada)}</span>
                        <span className="text-slate-400">→</span>
                        <span>{item.hora_saida ? formatTimeShort(item.hora_saida) : 'Agora'}</span>
                      </div>
                      <span className="text-[11px] font-bold text-[#142e53] dark:text-[#fffe42] block mt-0.5">
                        {duration}
                      </span>
                    </div>
                  </div>

                  {item.observacao_dia && (
                    <div className="mt-2.5 p-2.5 rounded-xl bg-white dark:bg-[#0d1c31] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs flex items-start gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#142e53] dark:text-[#fffe42] flex-shrink-0 mt-0.5" />
                      <span>{item.observacao_dia}</span>
                    </div>
                  )}

                  <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                    {item.foto_pertences_base64 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setBelongingsViewer({
                            url: item.foto_pertences_base64!,
                            title: `Pertences — ${dogName}`,
                            subtitle:
                              item.observacao_dia ||
                              `Hospedagem (Hotel) • ${formatDateDisplay(selectedDate)}`,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 font-bold hover:bg-amber-200 dark:hover:bg-amber-900/60 transition"
                      >
                        <Backpack className="w-3.5 h-3.5" />
                        <span>Ver pertences</span>
                      </button>
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center gap-2">
                      {dog && (
                        <button
                          type="button"
                          onClick={() => onEditCheckin(dog, item)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[#142e53] dark:text-[#fffe42] bg-white dark:bg-[#0d1c31] border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Editar Horário</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setPendingDelete({ id: item.id, dogName })}
                        className="p-1.5 rounded-lg bg-red-500 hover:bg-red-400 text-white transition"
                        title="Excluir check-in"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de Exportação de Relatórios */}
      <ReportExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        selectedDate={selectedDate}
        checkins={checkins}
        dogs={dogs}
      />

      {/* Modal de Confirmação de Exclusão */}
      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        title="Excluir Presença"
        description={`Tem certeza que deseja excluir o registro de presença de ${pendingDelete?.dogName || 'este cão'} em ${formatDateDisplay(selectedDate)}?`}
        confirmLabel="Excluir Registro"
        cancelLabel="Cancelar"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={async () => {
          if (!pendingDelete) return;
          setIsDeleting(true);
          try {
            await onDeleteCheckin(pendingDelete.id);
            setPendingDelete(null);
          } finally {
            setIsDeleting(false);
          }
        }}
        onCancel={() => setPendingDelete(null)}
      />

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

