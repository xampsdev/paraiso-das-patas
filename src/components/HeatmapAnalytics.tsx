import React, { useMemo, useState } from 'react';
import { Flame, Users } from 'lucide-react';
import { Checkin } from '../types';
import { generateHeatmapData } from '../lib/dataService';

interface HeatmapAnalyticsProps {
  checkins: Checkin[];
  days?: number;
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
  isLoading?: boolean;
}

function getDensityCellClasses(count: number): string {
  if (count <= 0) {
    return 'bg-[#0d1c31] text-slate-600 border-slate-800';
  }
  if (count <= 10) {
    return 'bg-emerald-900/50 text-emerald-200 border-emerald-800';
  }
  if (count <= 30) {
    return 'bg-emerald-600 text-white font-semibold border-emerald-500';
  }
  return 'bg-[#fffe42] text-[#142e53] font-bold border-[#fffe42]';
}

export const HeatmapAnalytics: React.FC<HeatmapAnalyticsProps> = ({
  checkins,
  days = 7,
  selectedDate,
  onSelectDate,
  isLoading = false,
}) => {
  const heatmap = useMemo(() => generateHeatmapData(checkins, days), [checkins, days]);
  const [activeCell, setActiveCell] = useState<{
    date: string;
    dayLabel: string;
    weekday: string;
    hour: number;
    count: number;
  } | null>(null);

  const inspected = activeCell || heatmap.peakSlot;

  return (
    <section
      aria-label="Mapa de calor de ocupação por hora"
      className="bg-[#07101d] border border-slate-700 rounded-2xl p-3.5 space-y-3"
    >
      {/* Cabeçalho do Card */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-white">
              Mapa de Calor do Pátio
            </h4>
            <p className="text-[11px] text-slate-400">
              Sobreposição horária (07h–18h • últimos {heatmap.days.length} dias)
            </p>
          </div>
        </div>

        {heatmap.peakSlot && (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0d1c31] border border-slate-700 text-[10px] font-extrabold text-[#fffe42] flex-shrink-0">
            <Users className="w-3 h-3" />
            <span>Pico: {heatmap.peakSlot.count}</span>
          </span>
        )}
      </div>

      {/* Insight de Demanda de Equipe */}
      {inspected && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#0d1c31] border border-slate-700 text-[11px]">
          <span className="text-slate-300 font-semibold">
            {activeCell ? 'Faixa selecionada:' : 'Maior demanda no pátio:'}{' '}
            <strong className="text-white">
              {inspected.weekday} ({inspected.dayLabel}) às {String(inspected.hour).padStart(2, '0')}h
            </strong>
          </span>
          <span className="font-black text-[#fffe42] flex-shrink-0">
            {inspected.count} {inspected.count === 1 ? 'cão' : 'cães'}
          </span>
        </div>
      )}

      {/* Matriz CSS Grid (Eixo Y: 07h..18h | Eixo X: Últimos 7 dias) */}
      {isLoading ? (
        <div className="py-10 text-center text-xs font-bold text-slate-400">
          Calculando densidade horária...
        </div>
      ) : (
        <div className="space-y-1">
          {/* Cabeçalho Eixo X (Dias) */}
          <div className="grid grid-cols-[38px_repeat(7,minmax(0,1fr))] gap-1 items-end pb-1">
            <span className="text-[10px] font-bold text-slate-500 text-right pr-1">Hora</span>
            {heatmap.days.map((col) => {
              const isSelected = selectedDate === col.date;
              return (
                <button
                  key={col.date}
                  type="button"
                  onClick={() => onSelectDate?.(col.date)}
                  className={`flex flex-col items-center py-1 rounded-lg transition ${
                    isSelected
                      ? 'bg-[#fffe42] text-[#07101d]'
                      : col.isToday
                      ? 'bg-[#0d1c31] text-[#fffe42] border border-slate-700'
                      : 'text-slate-300 hover:bg-[#0d1c31]'
                  }`}
                >
                  <span className="text-[10px] font-black leading-none">{col.weekday}</span>
                  <span className="text-[9px] font-bold opacity-80 mt-0.5 leading-none">
                    {col.dayLabel.substring(0, 5)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Linhas Eixo Y (07h às 18h) */}
          {heatmap.hours.map((hour) => (
            <div
              key={hour}
              className="grid grid-cols-[38px_repeat(7,minmax(0,1fr))] gap-1 items-center"
            >
              <span className="text-[10px] font-extrabold text-slate-400 text-right pr-1 tabular-nums">
                {String(hour).padStart(2, '0')}h
              </span>

              {heatmap.days.map((col) => {
                const count = heatmap.matrix[col.date]?.[hour] ?? 0;
                const isCellActive =
                  activeCell?.date === col.date && activeCell?.hour === hour;

                return (
                  <button
                    key={`${col.date}-${hour}`}
                    type="button"
                    onClick={() => {
                      setActiveCell({
                        date: col.date,
                        dayLabel: col.dayLabel,
                        weekday: col.weekday,
                        hour,
                        count,
                      });
                      onSelectDate?.(col.date);
                    }}
                    title={`${col.weekday} ${col.dayLabel} às ${String(hour).padStart(2, '0')}h: ${count} cães`}
                    className={`h-6 rounded-md border text-[10px] tabular-nums flex items-center justify-center transition active:scale-95 ${getDensityCellClasses(
                      count
                    )} ${isCellActive ? 'ring-2 ring-white' : ''}`}
                  >
                    {count > 0 ? count : ''}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* Legenda da Escala de Densidade */}
      <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-slate-300">
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-[#0d1c31] border border-slate-700 inline-block" />
          <span>0</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-emerald-900/50 border border-emerald-800 inline-block" />
          <span>1–10</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-emerald-600 border border-emerald-500 inline-block" />
          <span>11–30</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-[#fffe42] border border-[#fffe42] inline-block" />
          <span className="text-[#fffe42]">31+ Pico</span>
        </div>
      </div>
    </section>
  );
};
