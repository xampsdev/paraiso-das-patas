import React, { useState, useMemo } from 'react';
import { Plus, Search, Edit3, Phone, MessageCircle, AlertCircle, User, Dog as DogIcon, X } from 'lucide-react';
import { Dog } from '../types';
import { DogAvatar } from './DogAvatar';
import { PhotoViewerModal } from './PhotoViewerModal';
import { normalizeSearchText } from '../lib/dataService';

interface DogDirectoryProps {
  isOpen: boolean;
  onClose: () => void;
  dogs: Dog[];
  onNewDogClick: () => void;
  onEditDogClick: (dog: Dog) => void;
}

export const DogDirectory: React.FC<DogDirectoryProps> = ({
  isOpen,
  onClose,
  dogs,
  onNewDogClick,
  onEditDogClick,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'todos' | 'ativos' | 'inativos'>('ativos');
  const [selectedRaca, setSelectedRaca] = useState<string>('todas');
  const [viewerDog, setViewerDog] = useState<Dog | null>(null);

  const availableRacas = useMemo(() => {
    const unique = new Map<string, string>();
    dogs.forEach((dog) => {
      const cleaned = dog.raca?.trim();
      if (!cleaned) return;
      const key = normalizeSearchText(cleaned);
      if (!unique.has(key)) {
        unique.set(key, cleaned);
      }
    });
    return Array.from(unique.values()).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [dogs]);

  const filteredDogs = useMemo(() => {
    const normalizedTerm = normalizeSearchText(searchTerm);
    const normalizedSelectedRaca =
      selectedRaca === 'todas' ? '' : normalizeSearchText(selectedRaca);

    return dogs.filter((dog) => {
      if (filterStatus === 'ativos' && !dog.ativo) return false;
      if (filterStatus === 'inativos' && dog.ativo) return false;

      if (normalizedSelectedRaca) {
        if (normalizeSearchText(dog.raca) !== normalizedSelectedRaca) return false;
      }

      if (normalizedTerm) {
        const nameMatch = normalizeSearchText(dog.nome).includes(normalizedTerm);
        const tutorMatch = normalizeSearchText(dog.tutor_nome).includes(normalizedTerm);
        const racaMatch = normalizeSearchText(dog.raca).includes(normalizedTerm);
        return nameMatch || tutorMatch || racaMatch;
      }

      return true;
    });
  }, [dogs, filterStatus, selectedRaca, searchTerm]);

  if (!isOpen) return null;

  const activeCount = dogs.filter((d) => d.ativo).length;
  const inactiveCount = dogs.length - activeCount;

  const getWhatsAppLink = (dog: Dog) => {
    const cleanPhone = dog.telefone.replace(/\D/g, '');
    const phoneWithCountry = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
    return `https://wa.me/${phoneWithCountry}`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dogs-sheet-title"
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

        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#fffe42] text-[#07101d] flex items-center justify-center font-black">
              <DogIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 id="dogs-sheet-title" className="font-black text-base text-slate-900 dark:text-white">
                Cadastro de Cães
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeCount} cães ativos na creche
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onNewDogClick}
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500 text-[#07101d] font-black text-xs hover:bg-emerald-400 transition active:scale-95"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Novo</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar cadastro de cães"
              className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="space-y-2">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500 dark:text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar cão, raça ou tutor..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#142e53] dark:focus:border-[#fffe42]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-900 dark:text-white font-black"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFilterStatus('ativos')}
              className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                filterStatus === 'ativos'
                  ? 'bg-[#142e53] text-white border-[#142e53] dark:bg-[#fffe42] dark:text-[#07101d] dark:border-[#fffe42]'
                  : 'bg-slate-50 dark:bg-[#07101d] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              Ativos ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('inativos')}
              className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                filterStatus === 'inativos'
                  ? 'bg-[#142e53] text-white border-[#142e53] dark:bg-[#fffe42] dark:text-[#07101d] dark:border-[#fffe42]'
                  : 'bg-slate-50 dark:bg-[#07101d] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              Inativos ({inactiveCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('todos')}
              className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                filterStatus === 'todos'
                  ? 'bg-[#142e53] text-white border-[#142e53] dark:bg-[#fffe42] dark:text-[#07101d] dark:border-[#fffe42]'
                  : 'bg-slate-50 dark:bg-[#07101d] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              Todos ({dogs.length})
            </button>
          </div>

          {availableRacas.length > 0 && (
            <select
              aria-label="Filtrar por raça"
              value={selectedRaca}
              onChange={(e) => setSelectedRaca(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#142e53] dark:focus:border-[#fffe42]"
            >
              <option value="todas">Todas as raças ({availableRacas.length})</option>
              {availableRacas.map((breed) => (
                <option key={breed} value={breed}>
                  {breed}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Dog cards list */}
        {filteredDogs.length === 0 ? (
          <div className="p-6 text-center bg-slate-50 dark:bg-[#07101d] rounded-2xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm font-extrabold text-slate-900 dark:text-white">Nenhum cão encontrado</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Cadastre novos pets ou ajuste a busca.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredDogs.map((dog) => (
              <div
                key={dog.id}
                className={`p-3.5 rounded-2xl bg-slate-50 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 flex flex-col justify-between ${
                  !dog.ativo ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {dog.foto_base64 ? (
                      <button
                        type="button"
                        onClick={() => setViewerDog(dog)}
                        aria-label={`Ampliar foto de ${dog.nome}`}
                        className="rounded-full focus:outline-none focus:ring-2 focus:ring-[#142e53] dark:focus:ring-[#fffe42] active:scale-95 transition flex-shrink-0"
                      >
                        <DogAvatar nome={dog.nome} foto={dog.foto_base64} size="md" />
                      </button>
                    ) : (
                      <DogAvatar nome={dog.nome} foto={dog.foto_base64} size="md" />
                    )}
                    <div className="min-w-0">
                      <h4 className="font-black text-base text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                        <span className="truncate">{dog.nome}</span>
                        {!dog.ativo && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-sm bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold">
                            Inativo
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5 font-medium truncate">
                        <User className="w-3 h-3 text-slate-400 flex-shrink-0" />
                        <span className="truncate">
                          {dog.tutor_nome}
                          {dog.raca ? ` • ${dog.raca}` : ''}
                        </span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEditDogClick(dog)}
                    className="p-2 rounded-xl text-[#142e53] dark:text-[#fffe42] bg-white dark:bg-[#0d1c31] border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex-shrink-0"
                    title="Editar cão"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>

                {dog.observacoes && (
                  <div className="mt-2.5 p-2 rounded-xl bg-amber-50 dark:bg-[#0d1c31] border border-amber-300 dark:border-amber-400 text-amber-900 dark:text-amber-300 text-xs flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{dog.observacoes}</span>
                  </div>
                )}

                <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-200 font-bold flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    {dog.telefone}
                  </span>

                  <a
                    href={getWhatsAppLink(dog)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 text-[#07101d] font-black hover:bg-emerald-400 transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <PhotoViewerModal
        isOpen={Boolean(viewerDog?.foto_base64)}
        imageUrl={viewerDog?.foto_base64}
        title={viewerDog?.nome}
        subtitle={viewerDog?.raca || viewerDog?.tutor_nome}
        onClose={() => setViewerDog(null)}
      />
    </div>
  );
};
