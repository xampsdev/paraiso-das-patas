/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Dog, Checkin } from './types';
import {
  fetchAllDogs,
  fetchCheckinsByDate,
  createCheckin,
  performCheckout,
  createDog,
  updateDog,
  deleteDog,
  updateCheckin,
  deleteCheckin,
  getTodayDateString,
  getCurrentTimeString,
} from './lib/dataService';
import { getSupabase } from './lib/supabase';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { DailyPanel } from './components/DailyPanel';
import { DogDirectory } from './components/DogDirectory';
import { HistoryView } from './components/HistoryView';
import { CheckoutModal } from './components/CheckoutModal';
import { DailyNotesModal } from './components/DailyNotesModal';
import { DogModal } from './components/DogModal';
import { ConfigView } from './components/ConfigView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ReportExportModal } from './components/ReportExportModal';
import { TutorPortalView, extractStatusDogIdFromPath } from './components/TutorPortalView';
import { ConfirmModal } from './components/ConfirmModal';
import { DogAvatar } from './components/DogAvatar';
import { Check } from 'lucide-react';

export default function App() {
  // Interceptação de rota pública antes de inicializar qualquer estado/efeito administrativo
  const tutorDogId =
    typeof window !== 'undefined' ? extractStatusDogIdFromPath(window.location.pathname) : null;

  if (tutorDogId) {
    return <TutorPortalView dogId={tutorDogId} />;
  }

  return <AdminPanelApp />;
}

function AdminPanelApp() {
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [todayCheckins, setTodayCheckins] = useState<Checkin[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [historyCheckins, setHistoryCheckins] = useState<Checkin[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Bottom-Sheet secondary views (DailyPanel permanece estático ao fundo)
  const [activeSheet, setActiveSheet] = useState<'caes' | 'historico' | 'config' | null>(null);
  const [isDogModalOpen, setIsDogModalOpen] = useState(false);
  const [isDailyExportModalOpen, setIsDailyExportModalOpen] = useState(false);
  const [editingDog, setEditingDog] = useState<Dog | null>(null);
  const [pendingCheckInDog, setPendingCheckInDog] = useState<Dog | null>(null);
  const [isConfirmingCheckIn, setIsConfirmingCheckIn] = useState(false);
  const [checkoutData, setCheckoutData] = useState<{ dog: Dog; checkin: Checkin } | null>(null);
  const [notesData, setNotesData] = useState<{ dog: Dog; checkin: Checkin } | null>(null);

  // Toast feedback for fast touch operations
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3200);
  };

  // Load dogs and checkins
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const today = getTodayDateString();
      const [allDogs, todayChks] = await Promise.all([
        fetchAllDogs(),
        fetchCheckinsByDate(today),
      ]);
      setDogs(allDogs);
      setTodayCheckins(todayChks);

      // If viewing history for a different date, load that date as well
      if (selectedDate !== today) {
        const hist = await fetchCheckinsByDate(selectedDate);
        setHistoryCheckins(hist);
      } else {
        setHistoryCheckins(todayChks);
      }
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Set up Supabase Realtime subscription when connected
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;

    try {
      const channel = supabase
        .channel('schema-db-changes')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'checkins' },
          () => {
            loadData();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'dogs' },
          () => {
            loadData();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } catch (e) {
      console.warn('Realtime subscription não disponível:', e);
    }
  }, [loadData]);

  // When date changes in history
  const handleDateChange = async (newDate: string) => {
    setSelectedDate(newDate);
    setIsLoading(true);
    try {
      const chks = await fetchCheckinsByDate(newDate);
      setHistoryCheckins(chks);
    } finally {
      setIsLoading(false);
    }
  };

  // Execução real do Check-in após confirmação explícita no modal
  const handleCheckIn = async (dog: Dog) => {
    const nowTime = getCurrentTimeString().substring(0, 5);
    try {
      const newChk = await createCheckin(dog.id);
      setTodayCheckins((prev) => [newChk, ...prev.filter((c) => c.dog_id !== dog.id)]);
      if (selectedDate === getTodayDateString()) {
        setHistoryCheckins((prev) => [newChk, ...prev.filter((c) => c.dog_id !== dog.id)]);
      }
      showToast(`🐾 ${dog.nome}: Entrada confirmada às ${nowTime}!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha no check-in';
      showToast(`Erro: ${msg}`);
    }
  };

  const handleConfirmCheckIn = async () => {
    if (!pendingCheckInDog || isConfirmingCheckIn) return;
    setIsConfirmingCheckIn(true);
    try {
      await handleCheckIn(pendingCheckInDog);
    } finally {
      setIsConfirmingCheckIn(false);
      setPendingCheckInDog(null);
    }
  };

  // 1-Toque: Check-out
  const handleConfirmCheckout = async (
    checkinId: string,
    horaSaida: string,
    observacaoDia: string,
    fotoBase64?: string
  ) => {
    try {
      const updated = await performCheckout(checkinId, horaSaida, observacaoDia, fotoBase64);
      setTodayCheckins((prev) => prev.map((c) => (c.id === checkinId ? updated : c)));
      setHistoryCheckins((prev) => prev.map((c) => (c.id === checkinId ? updated : c)));
      showToast(`🏁 Check-out registrado com sucesso!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha no check-out';
      showToast(`Erro: ${msg}`);
    }
  };

  // Salvar nota do dia
  const handleSaveNotes = async (checkinId: string, observacaoDia: string) => {
    try {
      const updated = await updateCheckin(checkinId, { observacao_dia: observacaoDia });
      setTodayCheckins((prev) => prev.map((c) => (c.id === checkinId ? updated : c)));
      setHistoryCheckins((prev) => prev.map((c) => (c.id === checkinId ? updated : c)));
      showToast(`📝 Nota do dia atualizada!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao salvar nota';
      showToast(`Erro: ${msg}`);
    }
  };

  // Salvar ou atualizar cão
  const handleSaveDog = async (dogData: Omit<Dog, 'id' | 'created_at'>, id?: string) => {
    if (id) {
      const updated = await updateDog(id, dogData);
      setDogs((prev) => prev.map((d) => (d.id === id ? updated : d)));
      showToast(`Cão ${updated.nome} atualizado!`);
    } else {
      const created = await createDog(dogData);
      setDogs((prev) => [created, ...prev]);
      showToast(`🐾 Novo cão ${created.nome} cadastrado!`);
    }
    loadData();
  };

  // Deletar cão
  const handleDeleteDog = async (id: string) => {
    await deleteDog(id);
    setDogs((prev) => prev.filter((d) => d.id !== id));
    showToast(`Cadastro removido.`);
    loadData();
  };

  // Deletar check-in
  const handleDeleteCheckin = async (checkinId: string) => {
    await deleteCheckin(checkinId);
    setTodayCheckins((prev) => prev.filter((c) => c.id !== checkinId));
    setHistoryCheckins((prev) => prev.filter((c) => c.id !== checkinId));
    showToast(`Registro de presença excluído.`);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#07101d] text-slate-900 dark:text-white flex flex-col antialiased selection:bg-[#fffe42] selection:text-[#07101d]">
      {/* Top Header */}
      <Navbar
        onOpenSettings={() => setActiveSheet('config')}
        onOpenNewDog={() => {
          setEditingDog(null);
          setIsDogModalOpen(true);
        }}
        activeScreen={activeSheet === 'caes' ? 'caes' : activeSheet === 'historico' ? 'historico' : 'painel'}
      />

      {/* Radar Estático Principal (DailyPanel sempre montado ao fundo) */}
      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-5 pb-24 sm:pb-28">
        <DailyPanel
          dogs={dogs}
          todayCheckins={todayCheckins}
          selectedDate={selectedDate}
          isToday={selectedDate === getTodayDateString()}
          isLoading={isLoading}
          confirmingCheckInDogId={isConfirmingCheckIn ? pendingCheckInDog?.id ?? null : null}
          onCheckinClick={(dog) => setPendingCheckInDog(dog)}
          onCheckoutClick={(dog, checkin) => setCheckoutData({ dog, checkin })}
          onEditNotesClick={(dog, checkin) => setNotesData({ dog, checkin })}
          onNewDogClick={() => {
            setEditingDog(null);
            setIsDogModalOpen(true);
          }}
          onRefresh={loadData}
          onExportReport={() => setIsDailyExportModalOpen(true)}
        />
      </main>

      {/* Bottom Mobile Navigation Bar */}
      <BottomNav
        activeScreen={activeSheet === 'caes' ? 'caes' : activeSheet === 'historico' ? 'historico' : 'painel'}
        onSelectScreen={(screen) => {
          if (screen === 'painel') setActiveSheet(null);
          else setActiveSheet(screen);
        }}
        onOpenSettings={() => setActiveSheet('config')}
        activeDogsCount={dogs.filter((d) => d.ativo).length}
      />

      {/* Offline Connectivity Toast Indicator */}
      <OfflineIndicator />

      {/* Fast Feedback Toast Banner */}
      {toastMessage && (
        <aside
          aria-label="Notificações do sistema"
          className="fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-md flex items-center justify-between gap-2 rounded-2xl bg-[#142e53] dark:bg-[#0d1c31] text-white px-4 py-3 text-xs sm:text-sm font-extrabold shadow-2xl border-2 border-[#fffe42] animate-in slide-in-from-bottom-5 duration-200"
        >
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 stroke-[3] text-emerald-500" />
            <span>{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-white hover:text-[#fffe42] p-1 text-xs font-black"
          >
            ✕
          </button>
        </aside>
      )}

      {/* Secondary Bottom-Sheets sobre o DailyPanel estático */}
      <DogDirectory
        isOpen={activeSheet === 'caes'}
        onClose={() => setActiveSheet(null)}
        dogs={dogs}
        onNewDogClick={() => {
          setEditingDog(null);
          setIsDogModalOpen(true);
        }}
        onEditDogClick={(dog) => {
          setEditingDog(dog);
          setIsDogModalOpen(true);
        }}
      />

      <HistoryView
        isOpen={activeSheet === 'historico'}
        onClose={() => setActiveSheet(null)}
        selectedDate={selectedDate}
        onDateChange={handleDateChange}
        checkins={historyCheckins}
        dogs={dogs}
        isLoading={isLoading}
        onEditCheckin={(dog, checkin) => setCheckoutData({ dog, checkin })}
        onDeleteCheckin={handleDeleteCheckin}
      />

      <ConfigView
        isOpen={activeSheet === 'config'}
        onClose={() => setActiveSheet(null)}
        onConfigChanged={loadData}
      />

      {/* Action Modals (empilhados acima dos Bottom-Sheets secundários) */}
      {checkoutData && (
        <CheckoutModal
          isOpen={true}
          dog={checkoutData.dog}
          checkin={checkoutData.checkin}
          onClose={() => setCheckoutData(null)}
          onConfirm={handleConfirmCheckout}
        />
      )}

      {notesData && (
        <DailyNotesModal
          isOpen={true}
          dog={notesData.dog}
          checkin={notesData.checkin}
          onClose={() => setNotesData(null)}
          onSave={handleSaveNotes}
        />
      )}

      {isDogModalOpen && (
        <DogModal
          isOpen={true}
          dogToEdit={editingDog}
          onClose={() => {
            setIsDogModalOpen(false);
            setEditingDog(null);
          }}
          onSave={handleSaveDog}
          onDelete={handleDeleteDog}
        />
      )}

      {/* Modal de Relatório do Dia */}
      <ReportExportModal
        isOpen={isDailyExportModalOpen}
        onClose={() => setIsDailyExportModalOpen(false)}
        selectedDate={getTodayDateString()}
        checkins={todayCheckins}
        dogs={dogs}
      />

      {/* Modal de Confirmação de Check-in (Swipe-to-Action) */}
      <ConfirmModal
        isOpen={Boolean(pendingCheckInDog)}
        title="Confirmar check-in?"
        icon={
          pendingCheckInDog ? (
            <DogAvatar
              nome={pendingCheckInDog.nome}
              foto={pendingCheckInDog.foto_base64}
              size="md"
            />
          ) : undefined
        }
        description={
          pendingCheckInDog ? (
            <>
              <span>
                Registrar a entrada de{' '}
                <strong className="text-slate-900 dark:text-white">{pendingCheckInDog.nome}</strong>{' '}
                agora?
              </span>
              <span className="block mt-1 text-xs text-slate-500 dark:text-slate-400">
                Tutor(a): <strong className="text-slate-700 dark:text-slate-200">{pendingCheckInDog.tutor_nome}</strong>
              </span>
            </>
          ) : null
        }
        confirmLabel="SIM"
        cancelLabel="NÃO"
        variant="success"
        isLoading={isConfirmingCheckIn}
        onConfirm={handleConfirmCheckIn}
        onCancel={() => {
          if (!isConfirmingCheckIn) setPendingCheckInDog(null);
        }}
      />
    </div>
  );
}
