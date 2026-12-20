import React, { useState, useEffect, useRef } from 'react';
import {
  Dog as DogIcon,
  X,
  Check,
  Trash2,
  Phone,
  User,
  FileText,
  ToggleLeft,
  ToggleRight,
  Camera,
  Loader2,
  ZoomIn,
} from 'lucide-react';
import { Dog } from '../types';
import { ConfirmModal } from './ConfirmModal';
import { DogAvatar } from './DogAvatar';
import { compressDogAvatar } from '../lib/imageUtils';

interface DogModalProps {
  isOpen: boolean;
  dogToEdit: Dog | null;
  onClose: () => void;
  onSave: (dogData: Omit<Dog, 'id' | 'created_at'>, id?: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

const COMMON_BREEDS = [
  'SRD (Vira-lata)',
  'Golden Retriever',
  'Border Collie',
  'Bulldog Francês',
  'Shih Tzu',
  'Pitbull',
  'American Bully',
  'Beagle',
  'Dachshund (Salsicha)',
  'Chow Chow',
  'Staffordshire Bull Terrier',
  'Spitz Alemão',
  'Poodle',
  'Labrador',
  'Pastor Alemão',
  'Yorkshire',
  'Lhasa Apso',
  'Pug',
  'Maltês',
  'Husky Siberiano',
] as const;

export const DogModal: React.FC<DogModalProps> = ({
  isOpen,
  dogToEdit,
  onClose,
  onSave,
  onDelete,
}) => {
  const [nome, setNome] = useState('');
  const [raca, setRaca] = useState('');
  const [tutorNome, setTutorNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [fotoBase64, setFotoBase64] = useState<string | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isPhotoLightboxOpen, setIsPhotoLightboxOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (dogToEdit) {
      setNome(dogToEdit.nome);
      setRaca(dogToEdit.raca || '');
      setTutorNome(dogToEdit.tutor_nome);
      setTelefone(dogToEdit.telefone);
      setObservacoes(dogToEdit.observacoes || '');
      setAtivo(dogToEdit.ativo);
      setFotoBase64(dogToEdit.foto_base64 || null);
    } else {
      setNome('');
      setRaca('');
      setTutorNome('');
      setTelefone('');
      setObservacoes('');
      setAtivo(true);
      setFotoBase64(null);
    }
    setErrorMsg('');
    setPhotoError(null);
    setIsProcessingPhoto(false);
    setIsPhotoLightboxOpen(false);
    setIsDeleteConfirmOpen(false);
  }, [dogToEdit, isOpen]);

  useEffect(() => {
    if (!isPhotoLightboxOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPhotoLightboxOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isPhotoLightboxOpen]);

  // Phone mask for Brazilian numbers
  const handlePhoneChange = (val: string) => {
    const raw = val.replace(/\D/g, '');
    if (raw.length <= 11) {
      let formatted = raw;
      if (raw.length > 2) {
        formatted = `(${raw.slice(0, 2)}) ${raw.slice(2)}`;
      }
      if (raw.length > 7) {
        formatted = `(${raw.slice(0, 2)}) ${raw.slice(2, 7)}-${raw.slice(7, 11)}`;
      }
      setTelefone(formatted);
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Limpa o input para permitir reenviar a mesma foto caso o usuário remova e selecione novamente
    e.target.value = '';
    if (!file) return;

    setPhotoError(null);
    setIsProcessingPhoto(true);
    try {
      const compressed = await compressDogAvatar(file);
      setFotoBase64(compressed);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao processar a foto selecionada.';
      setPhotoError(msg);
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleAvatarClick = () => {
    if (isProcessingPhoto) return;
    if (fotoBase64) {
      setIsPhotoLightboxOpen(true);
    } else {
      fileInputRef.current?.click();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      setErrorMsg('Informe o nome do cão.');
      return;
    }
    if (!tutorNome.trim()) {
      setErrorMsg('Informe o nome do tutor.');
      return;
    }
    if (!telefone.trim()) {
      setErrorMsg('Informe o telefone do tutor.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      await onSave(
        {
          nome: nome.trim(),
          raca: raca.trim() || null,
          tutor_nome: tutorNome.trim(),
          telefone: telefone.trim(),
          observacoes: observacoes.trim() || null,
          ativo,
          foto_base64: fotoBase64,
        },
        dogToEdit ? dogToEdit.id : undefined
      );
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar cão';
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!dogToEdit || !onDelete) return;
    setIsSubmitting(true);
    try {
      await onDelete(dogToEdit.id);
      setIsDeleteConfirmOpen(false);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao deletar';
      setErrorMsg(msg);
      setIsDeleteConfirmOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dog-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/90 p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-[#0d1c31] border-t border-slate-200 dark:border-slate-700 sm:border rounded-t-3xl sm:rounded-3xl p-5 mb-0 sm:mb-auto overflow-y-auto max-h-[90vh] shadow-2xl text-slate-900 dark:text-white"
      >
        {/* Handle visual mobile-native */}
        <div
          aria-hidden="true"
          className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto mb-4"
        />

        {/* Header */}
        <div className="flex justify-between items-center pb-4 mb-4 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#fffe42] text-[#07101d] flex items-center justify-center font-black">
              <DogIcon className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 id="dog-modal-title" className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                {dogToEdit ? `Editar ${dogToEdit.nome}` : 'Cadastrar Novo Cão'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {dogToEdit ? 'Atualize os dados e contatos' : 'Adicione o pet à lista da creche'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-400 text-xs font-extrabold border border-red-300 dark:border-red-500"
            >
              {errorMsg}
            </div>
          )}

          {/* Foto de Perfil do Pet (sem capture fixo para permitir câmera ou galeria) */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 flex flex-col items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="hidden"
            />

            <div className="relative">
              <button
                type="button"
                onClick={handleAvatarClick}
                disabled={isProcessingPhoto}
                aria-label={fotoBase64 ? 'Ampliar foto do cão' : 'Adicionar foto do cão'}
                className="relative rounded-full focus:outline-none focus:ring-2 focus:ring-[#142e53] dark:focus:ring-[#fffe42] active:scale-95 transition"
              >
                <DogAvatar
                  nome={nome || dogToEdit?.nome || 'Pet'}
                  foto={fotoBase64}
                  size="lg"
                />
                {isProcessingPhoto && (
                  <div className="absolute inset-0 rounded-full bg-black/60 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 text-[#fffe42] animate-spin" />
                  </div>
                )}
                {fotoBase64 && !isProcessingPhoto && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-[#142e53] dark:bg-[#fffe42] text-white dark:text-[#07101d] border-2 border-white dark:border-[#0d1c31] flex items-center justify-center shadow">
                    <ZoomIn className="w-3.5 h-3.5 stroke-[2.5]" />
                  </span>
                )}
              </button>
            </div>

            {isProcessingPhoto ? (
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Comprimindo foto...</span>
              </p>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0d1c31] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition active:scale-95"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{fotoBase64 ? 'Alterar foto' : 'Adicionar foto'}</span>
                </button>

                {fotoBase64 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFotoBase64(null);
                      setPhotoError(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-500 text-red-700 dark:text-red-400 font-bold text-xs hover:bg-red-100 dark:hover:bg-red-900 transition active:scale-95"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remover foto</span>
                  </button>
                )}
              </div>
            )}

            {fotoBase64 && !isProcessingPhoto && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Toque na foto para ampliar.
              </p>
            )}

            {photoError && (
              <p
                role="alert"
                className="text-xs font-extrabold text-red-600 dark:text-red-400 text-center"
              >
                {photoError}
              </p>
            )}
          </div>

          {/* Nome do cão */}
          <div>
            <label className="block text-xs font-extrabold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
              <span>Nome do Cão *</span>
            </label>
            <input
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Thor, Mel, Pipoca..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white placeholder-slate-400 text-sm font-bold focus:outline-none focus:border-[#142e53] dark:focus:border-[#fffe42]"
            />
          </div>

          {/* Raça (Opcional com sugestões rápidas) */}
          <div>
            <label
              htmlFor="dog-raca-input"
              className="block text-xs font-extrabold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5"
            >
              <span>Raça</span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                (opcional)
              </span>
            </label>
            <input
              id="dog-raca-input"
              type="text"
              list="racas-comuns"
              value={raca}
              onChange={(e) => setRaca(e.target.value)}
              placeholder="Ex: Golden Retriever, SRD (Vira-lata)..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white placeholder-slate-400 text-sm font-bold focus:outline-none focus:border-[#142e53] dark:focus:border-[#fffe42]"
            />
            <datalist id="racas-comuns">
              {COMMON_BREEDS.map((breed) => (
                <option key={breed} value={breed} />
              ))}
            </datalist>
          </div>

          {/* Nome do Tutor */}
          <div>
            <label className="block text-xs font-extrabold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Nome do Tutor(a) *</span>
            </label>
            <input
              type="text"
              required
              value={tutorNome}
              onChange={(e) => setTutorNome(e.target.value)}
              placeholder="Ex: Carlos Silva"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white placeholder-slate-400 text-sm font-bold focus:outline-none focus:border-[#142e53] dark:focus:border-[#fffe42]"
            />
          </div>

          {/* Telefone / WhatsApp */}
          <div>
            <label className="block text-xs font-extrabold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Telefone / WhatsApp *</span>
            </label>
            <input
              type="tel"
              required
              value={telefone}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="(11) 98765-4321"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white placeholder-slate-400 text-sm font-bold focus:outline-none focus:border-[#142e53] dark:focus:border-[#fffe42]"
            />
          </div>

          {/* Observações */}
          <div>
            <label className="block text-xs font-extrabold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Observações Fixas (Saúde, Alergias, Ração, Medicamentos)</span>
            </label>
            <textarea
              rows={2}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Ex: Alérgico a frango, toma remédio às 14h, sociável com outros cães..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white placeholder-slate-400 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#142e53] dark:focus:border-[#fffe42]"
            />
          </div>

          {/* Status Ativo / Inativo */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700">
            <div>
              <span className="font-extrabold text-xs text-slate-900 dark:text-white">Status do Cão</span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {ativo ? 'Cão ativo (aparece no painel diário)' : 'Inativo (arquivado temporariamente)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAtivo(!ativo)}
              aria-label="Alternar status ativo"
              className="focus:outline-none"
            >
              {ativo ? (
                <ToggleRight className="w-8 h-8 text-emerald-500" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-slate-400 dark:text-slate-500" />
              )}
            </button>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2">
            {dogToEdit && onDelete && (
              <button
                type="button"
                onClick={() => setIsDeleteConfirmOpen(true)}
                disabled={isSubmitting || isProcessingPhoto}
                className="p-3 rounded-2xl bg-red-500 hover:bg-red-400 text-white transition active:scale-95 disabled:opacity-50"
                title="Excluir cão"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#07101d] text-slate-900 dark:text-white font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-800 transition active:scale-95"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isSubmitting || isProcessingPhoto}
              className="flex-1 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#07101d] font-black text-sm shadow-md flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{isSubmitting ? 'Salvando...' : dogToEdit ? 'Atualizar' : 'Cadastrar'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Lightbox de Foto Ampliada */}
      {isPhotoLightboxOpen && fotoBase64 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Foto ampliada de ${nome || dogToEdit?.nome || 'pet'}`}
          onClick={(e) => {
            e.stopPropagation();
            setIsPhotoLightboxOpen(false);
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xs bg-white dark:bg-[#0d1c31] border border-slate-200 dark:border-slate-700 rounded-3xl p-4 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">
                {nome || dogToEdit?.nome || 'Foto do Pet'}
              </h4>
              <button
                type="button"
                onClick={() => setIsPhotoLightboxOpen(false)}
                aria-label="Fechar foto ampliada"
                className="p-1.5 rounded-full bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={fotoBase64}
              alt={nome || dogToEdit?.nome || 'Foto do Pet'}
              className="w-full aspect-square object-cover rounded-2xl border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        title="Remover Cadastro"
        description={`Tem certeza que deseja remover o cadastro de ${dogToEdit?.nome || 'este cão'}? Todos os check-ins locais vinculados também serão excluídos.`}
        confirmLabel="Excluir Cão"
        cancelLabel="Cancelar"
        variant="danger"
        isLoading={isSubmitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsDeleteConfirmOpen(false)}
      />
    </div>
  );
};
