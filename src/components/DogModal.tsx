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
  Image as ImageIcon,
  ZoomIn,
} from 'lucide-react';
import { Dog } from '../types';
import { ConfirmModal } from './ConfirmModal';
import { DogAvatar } from './DogAvatar';
import { PhotoCropModal } from './PhotoCropModal';
import { PhotoViewerModal } from './PhotoViewerModal';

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
  const [cropImageUrl, setCropImageUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isPhotoViewerOpen, setIsPhotoViewerOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const closeCropModal = () => {
    setCropImageUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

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
    setCropImageUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setIsPhotoViewerOpen(false);
    setIsDeleteConfirmOpen(false);
  }, [dogToEdit, isOpen]);

  // Libera ObjectURL pendente caso o componente seja desmontado
  useEffect(() => {
    return () => {
      if (cropImageUrl) {
        URL.revokeObjectURL(cropImageUrl);
      }
    };
  }, [cropImageUrl]);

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

  const handlePhotoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Limpa o input para permitir reenviar a mesma foto consecutivamente
    e.target.value = '';
    if (!file) return;

    if (file.type && !file.type.startsWith('image/')) {
      setPhotoError('Formato inválido. Selecione um arquivo de imagem (JPG, PNG ou WEBP).');
      return;
    }

    setPhotoError(null);
    const objectUrl = URL.createObjectURL(file);
    setCropImageUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return objectUrl;
    });
  };

  const handleCropApply = (croppedDataUrl: string) => {
    setFotoBase64(croppedDataUrl);
    setPhotoError(null);
    closeCropModal();
  };

  const handleAvatarClick = () => {
    if (fotoBase64) {
      setIsPhotoViewerOpen(true);
    } else {
      galleryInputRef.current?.click();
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

          {/* Foto de Perfil do Pet com botões dedicados de Câmera Traseira e Galeria */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 flex flex-col items-center gap-3">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoFileSelect}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoFileSelect}
              className="hidden"
            />

            <div className="relative">
              <button
                type="button"
                onClick={handleAvatarClick}
                aria-label={fotoBase64 ? 'Ampliar foto do cão' : 'Selecionar foto do cão'}
                className="relative rounded-full focus:outline-none focus:ring-2 focus:ring-[#142e53] dark:focus:ring-[#fffe42] active:scale-95 transition"
              >
                <DogAvatar
                  nome={nome || dogToEdit?.nome || 'Pet'}
                  foto={fotoBase64}
                  size="lg"
                />
                {fotoBase64 && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-[#142e53] dark:bg-[#fffe42] text-white dark:text-[#07101d] border-2 border-white dark:border-[#0d1c31] flex items-center justify-center shadow">
                    <ZoomIn className="w-3.5 h-3.5 stroke-[2.5]" />
                  </span>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 w-full">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#142e53] dark:bg-[#fffe42] text-white dark:text-[#07101d] font-extrabold text-xs hover:opacity-90 transition active:scale-95"
              >
                <Camera className="w-4 h-4 stroke-[2.25]" />
                <span>Tirar Foto</span>
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0d1c31] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition active:scale-95"
              >
                <ImageIcon className="w-4 h-4" />
                <span>Galeria</span>
              </button>

              {fotoBase64 && (
                <button
                  type="button"
                  onClick={() => {
                    setFotoBase64(null);
                    setPhotoError(null);
                  }}
                  className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-500 text-red-700 dark:text-red-400 font-bold text-xs hover:bg-red-100 dark:hover:bg-red-900 transition active:scale-95"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remover foto</span>
                </button>
              )}
            </div>

            {fotoBase64 && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Toque na foto para ampliar com zoom.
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
                disabled={isSubmitting}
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
              disabled={isSubmitting}
              className="flex-1 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#07101d] font-black text-sm shadow-md flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{isSubmitting ? 'Salvando...' : dogToEdit ? 'Atualizar' : 'Cadastrar'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Modal de Enquadramento e Recorte antes de salvar */}
      <PhotoCropModal
        isOpen={Boolean(cropImageUrl)}
        imageUrl={cropImageUrl}
        dogName={nome || dogToEdit?.nome}
        onApply={handleCropApply}
        onCancel={closeCropModal}
      />

      {/* Modal de Visualização em Tela Cheia com Zoom Interativo */}
      <PhotoViewerModal
        isOpen={isPhotoViewerOpen && Boolean(fotoBase64)}
        imageUrl={fotoBase64}
        title={nome || dogToEdit?.nome || 'Foto do Pet'}
        subtitle={raca.trim() || undefined}
        onClose={() => setIsPhotoViewerOpen(false)}
      />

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
