import React, { useEffect, useState, useCallback } from 'react';
import {
  Clock,
  Sparkles,
  CheckCircle2,
  LogIn,
  LogOut,
  RefreshCw,
  Calendar,
  Camera,
  PawPrint,
} from 'lucide-react';
import { getSupabase } from '../lib/supabase';
import {
  getTodayDateString,
  formatTimeShort,
  calculateDuration,
  parseLocalDateString,
} from '../lib/dataService';
import { DogAvatar } from './DogAvatar';

interface TutorPortalViewProps {
  dogId?: string;
}

interface PublicTutorStatus {
  dogName: string;
  dogPhotoBase64?: string;
  inSpace: boolean;
  data: string;
  horaEntrada: string;
  horaSaida: string | null;
  observacaoDia: string | null;
  fotoBase64?: string;
}

const LOCAL_STORAGE_DOGS = 'creche_local_dogs_v1';
const LOCAL_STORAGE_CHECKINS = 'creche_local_checkins_v1';

export function extractStatusDogIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/status\/([^/]+)\/?$/i);
  if (!match || !match[1]) return null;
  try {
    const decoded = decodeURIComponent(match[1]).trim();
    return decoded.length > 0 ? decoded : null;
  } catch {
    return null;
  }
}

function sanitizeImageDataUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  // Permite apenas data URIs de imagem Base64 para evitar injeção de esquemas inválidos
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  return undefined;
}

function parseDailyTags(observacaoDia: string | null): string[] {
  if (!observacaoDia) return [];
  return observacaoDia
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function formatDisplayDate(dateStr: string): string {
  const dateObj = parseLocalDateString(dateStr);
  const dd = String(dateObj.getDate()).padStart(2, '0');
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const yyyy = dateObj.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export const TutorPortalView: React.FC<TutorPortalViewProps> = ({ dogId }) => {
  const [statusData, setStatusData] = useState<PublicTutorStatus | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [todayDate] = useState<string>(() => getTodayDateString());

  const resolvedDogId =
    dogId ||
    (typeof window !== 'undefined' ? extractStatusDogIdFromPath(window.location.pathname) : null);

  const fetchPublicStatus = useCallback(async () => {
    setIsLoading(true);
    try {
      if (!resolvedDogId) {
        setStatusData(null);
        return;
      }

      const today = getTodayDateString();
      const supabase = getSupabase();

      if (supabase) {
        // Projeção restrita: seleciona estritamente campos públicos não-sensíveis
        const [{ data: dogRow, error: dogError }, { data: checkinRow, error: checkinError }] =
          await Promise.all([
            supabase
              .from('dogs')
              .select('id, nome, foto_base64')
              .eq('id', resolvedDogId)
              .maybeSingle(),
            supabase
              .from('checkins')
              .select('id, dog_id, data, hora_entrada, hora_saida, observacao_dia, foto_base64')
              .eq('dog_id', resolvedDogId)
              .eq('data', today)
              .order('hora_entrada', { ascending: false })
              .limit(1)
              .maybeSingle(),
          ]);

        if (dogError || checkinError || !dogRow || !checkinRow) {
          setStatusData(null);
          return;
        }

        setStatusData({
          dogName: dogRow.nome,
          dogPhotoBase64: sanitizeImageDataUrl(dogRow.foto_base64),
          inSpace: checkinRow.hora_saida === null,
          data: checkinRow.data,
          horaEntrada: checkinRow.hora_entrada,
          horaSaida: checkinRow.hora_saida,
          observacaoDia: checkinRow.observacao_dia,
          fotoBase64: sanitizeImageDataUrl(checkinRow.foto_base64),
        });
        return;
      }

      // Fallback local restrito aos mesmos campos públicos quando Supabase não está configurado
      if (typeof window !== 'undefined') {
        const rawDogs = localStorage.getItem(LOCAL_STORAGE_DOGS);
        const rawCheckins = localStorage.getItem(LOCAL_STORAGE_CHECKINS);
        const parsedDogs: Array<{ id: string; nome: string; foto_base64?: string | null }> = rawDogs
          ? JSON.parse(rawDogs)
          : [];
        const parsedCheckins: Array<{
          dog_id: string;
          data: string;
          hora_entrada: string;
          hora_saida: string | null;
          observacao_dia: string | null;
          foto_base64?: string;
        }> = rawCheckins ? JSON.parse(rawCheckins) : [];

        const dogMatch = parsedDogs.find((d) => d.id === resolvedDogId);
        const checkinMatch = parsedCheckins.find(
          (c) => c.dog_id === resolvedDogId && c.data === today
        );

        if (!dogMatch || !checkinMatch) {
          setStatusData(null);
          return;
        }

        setStatusData({
          dogName: dogMatch.nome,
          dogPhotoBase64: sanitizeImageDataUrl(dogMatch.foto_base64),
          inSpace: checkinMatch.hora_saida === null,
          data: checkinMatch.data,
          horaEntrada: checkinMatch.hora_entrada,
          horaSaida: checkinMatch.hora_saida,
          observacaoDia: checkinMatch.observacao_dia,
          fotoBase64: sanitizeImageDataUrl(checkinMatch.foto_base64),
        });
        return;
      }

      setStatusData(null);
    } catch {
      setStatusData(null);
    } finally {
      setIsLoading(false);
    }
  }, [resolvedDogId]);

  useEffect(() => {
    fetchPublicStatus();
  }, [fetchPublicStatus]);

  const tags = parseDailyTags(statusData?.observacaoDia ?? null);
  const duration = statusData
    ? calculateDuration(statusData.horaEntrada, statusData.horaSaida)
    : '';

  return (
    <div className="min-h-screen bg-[#07101d] text-white antialiased px-4 py-6 flex flex-col items-center selection:bg-[#fffe42] selection:text-[#07101d]">
      <div className="w-full max-w-md space-y-5">
        {/* Cabeçalho do Portal do Tutor */}
        <header className="flex items-center justify-between bg-[#0d1c31] border border-slate-700 rounded-3xl px-5 py-4 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#fffe42] text-[#07101d] flex items-center justify-center font-black">
              <PawPrint className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#fffe42]">
                Paraíso das Patas
              </p>
              <h1 className="text-base font-black tracking-tight text-white">
                Acompanhamento do Dia
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchPublicStatus}
            disabled={isLoading}
            aria-label="Atualizar status"
            className="p-2.5 rounded-xl bg-[#07101d] border border-slate-700 text-slate-200 hover:text-[#fffe42] active:scale-95 transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </header>

        {/* Data atual */}
        <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-300">
          <Calendar className="w-3.5 h-3.5 text-[#fffe42]" />
          <span>Hoje • {formatDisplayDate(statusData?.data || todayDate)}</span>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="bg-[#0d1c31] border border-slate-700 rounded-3xl p-8 text-center space-y-3">
            <div className="w-10 h-10 rounded-full border-4 border-slate-700 border-t-[#fffe42] animate-spin mx-auto" />
            <p className="text-sm font-bold text-slate-300">Buscando atividades de hoje...</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !statusData && (
          <section className="bg-[#0d1c31] border border-slate-700 rounded-3xl p-8 text-center space-y-4 shadow-xl">
            <div className="w-16 h-16 rounded-2xl bg-[#07101d] border border-slate-700 flex items-center justify-center mx-auto text-slate-400">
              <PawPrint className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-black text-white">
                Nenhuma atividade registrada para hoje.
              </h2>
              <p className="text-xs text-slate-400">
                Assim que o check-in for realizado na creche, a linha do tempo aparecerá aqui.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchPublicStatus}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#fffe42] text-[#07101d] text-xs font-black active:scale-95 transition"
            >
              <RefreshCw className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Verificar novamente</span>
            </button>
          </section>
        )}

        {/* Conteúdo Principal */}
        {!isLoading && statusData && (
          <main className="space-y-5">
            {/* Cartão de Identidade e Status */}
            <section className="bg-[#0d1c31] border border-slate-700 rounded-3xl p-5 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <DogAvatar nome={statusData.dogName} foto={statusData.dogPhotoBase64} size="md" />
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Pet em acompanhamento
                    </span>
                    <h2 className="text-2xl font-black tracking-tight text-white mt-0.5 truncate">
                      {statusData.dogName}
                    </h2>
                  </div>
                </div>

                {statusData.inSpace ? (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500 text-[#07101d] text-xs font-black uppercase tracking-wide flex-shrink-0">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#07101d] opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#07101d]" />
                    </span>
                    Em Atividade
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-700 text-slate-200 text-xs font-black uppercase tracking-wide flex-shrink-0">
                    <span className="inline-flex rounded-full h-2 w-2 bg-slate-400" />
                    Descansando em Casa
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-700">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#fffe42]" />
                  Permanência
                </span>
                <span className="px-3 py-1 rounded-full bg-[#07101d] border border-slate-700 text-xs font-black text-[#fffe42]">
                  {duration || '--'}
                </span>
              </div>
            </section>

            {/* Foto em Destaque */}
            {statusData.fotoBase64 && (
              <section className="bg-[#0d1c31] border border-slate-700 rounded-3xl overflow-hidden shadow-xl">
                <div className="px-5 py-3 border-b border-slate-700 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-[#fffe42]" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">
                    Registro Fotográfico de Hoje
                  </h3>
                </div>
                <img
                  src={statusData.fotoBase64}
                  alt={`Foto de ${statusData.dogName} hoje na creche`}
                  className="w-full max-h-80 object-cover block"
                />
              </section>
            )}

            {/* Timeline do Dia */}
            <section className="bg-[#0d1c31] border border-slate-700 rounded-3xl p-5 shadow-xl space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#fffe42]" />
                <h3 className="text-xs font-black uppercase tracking-wider text-white">
                  Timeline do Dia
                </h3>
              </div>

              <ol className="relative border-l-2 border-slate-700 ml-3 pl-6 space-y-6">
                {/* Evento 1: Entrada */}
                <li className="relative">
                  <span className="absolute -left-[33px] top-0.5 w-4 h-4 rounded-full bg-emerald-500 border-4 border-[#0d1c31]" />
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-black text-white flex items-center gap-1.5">
                      <LogIn className="w-4 h-4 text-emerald-400" />
                      Entrada na Creche
                    </p>
                    <span className="text-xs font-black text-[#fffe42] bg-[#07101d] border border-slate-700 px-2.5 py-1 rounded-lg">
                      {formatTimeShort(statusData.horaEntrada)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Check-in confirmado e recepção concluída.
                  </p>
                </li>

                {/* Evento 2: Resumo / Tags do Dia */}
                <li className="relative">
                  <span className="absolute -left-[33px] top-0.5 w-4 h-4 rounded-full bg-[#fffe42] border-4 border-[#0d1c31]" />
                  <p className="text-sm font-black text-white">Atividades e Observações</p>
                  {tags.length > 0 ? (
                    <div className="flex flex-wrap gap-2 mt-2.5">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#07101d] border border-slate-700 text-xs font-bold text-[#fffe42]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                          <span>{tag}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 mt-1">
                      {statusData.inSpace
                        ? 'Aproveitando as atividades e recreação no espaço.'
                        : 'Sem observações adicionais registradas.'}
                    </p>
                  )}
                </li>

                {/* Evento 3: Saída / Status Atual */}
                <li className="relative">
                  <span
                    className={`absolute -left-[33px] top-0.5 w-4 h-4 rounded-full border-4 border-[#0d1c31] ${
                      statusData.inSpace ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  {statusData.horaSaida ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-black text-white flex items-center gap-1.5">
                          <LogOut className="w-4 h-4 text-slate-300" />
                          Atividades Encerradas
                        </p>
                        <span className="text-xs font-black text-white bg-[#07101d] border border-slate-700 px-2.5 py-1 rounded-lg">
                          {formatTimeShort(statusData.horaSaida)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Check-out finalizado com permanência total de {duration}.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-black text-emerald-400">Em Atividade Agora</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {statusData.dogName} segue no espaço sob supervisão da equipe.
                      </p>
                    </>
                  )}
                </li>
              </ol>
            </section>
          </main>
        )}
      </div>
    </div>
  );
};
