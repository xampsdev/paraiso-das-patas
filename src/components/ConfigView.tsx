import React, { useState, useEffect } from 'react';
import {
  Database,
  Check,
  Copy,
  ExternalLink,
  X,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  Sun,
  Moon,
  Settings2,
  UploadCloud,
} from 'lucide-react';
import {
  getStoredSupabaseConfig,
  saveStoredSupabaseConfig,
  clearStoredSupabaseConfig,
  isSupabaseConfigured,
  getSupabase,
  normalizeSupabaseUrl,
  SUPABASE_SQL_SCHEMA,
} from '../lib/supabase';
import { syncLocalStorageToSupabase, getLocalStorageSummary } from '../lib/dataService';
import { useTheme } from '../hooks/useTheme';
import { ConfirmModal } from './ConfirmModal';

export interface ConfigViewProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigChanged: () => void;
}

export const ConfigView: React.FC<ConfigViewProps> = ({
  isOpen,
  onClose,
  onConfigChanged,
}) => {
  const currentConfig = getStoredSupabaseConfig();
  const [url, setUrl] = useState(currentConfig.url);
  const [anonKey, setAnonKey] = useState(currentConfig.anonKey);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSyncConfirmOpen, setIsSyncConfirmOpen] = useState(false);
  const [syncResult, setSyncResult] = useState<{ success: boolean; message: string } | null>(null);
  const [localCounts, setLocalCounts] = useState(() => getLocalStorageSummary());

  const { theme, setTheme, isDark, toggleTheme } = useTheme();
  const isConfigured = isSupabaseConfigured();

  useEffect(() => {
    if (isOpen) {
      setLocalCounts(getLocalStorageSummary());
      const latestConfig = getStoredSupabaseConfig();
      setUrl(latestConfig.url);
      setAnonKey(latestConfig.anonKey);
    }
  }, [isOpen]);

  const handleSave = async () => {
    const cleanUrl = normalizeSupabaseUrl(url);
    setUrl(cleanUrl);
    saveStoredSupabaseConfig(cleanUrl, anonKey);
    setTestResult(null);
    onConfigChanged();
  };

  const handleClear = () => {
    clearStoredSupabaseConfig();
    setUrl('');
    setAnonKey('');
    setTestResult(null);
    setSyncResult(null);
    onConfigChanged();
  };

  const handleTestConnection = async () => {
    const cleanUrl = normalizeSupabaseUrl(url);
    setUrl(cleanUrl);
    saveStoredSupabaseConfig(cleanUrl, anonKey);
    setIsTesting(true);
    setTestResult(null);

    const client = getSupabase();
    if (!client) {
      setTestResult({
        success: false,
        message: 'Preencha a URL e a Anon Key válidas do Supabase.',
      });
      setIsTesting(false);
      return;
    }

    try {
      const { error } = await client.from('dogs').select('count', { count: 'exact', head: true });
      if (error) {
        if (error.code === '42P01' || error.message?.includes('relation "public.dogs" does not exist')) {
          setTestResult({
            success: false,
            message:
              'Conectou ao Supabase! Porém a tabela "dogs" ainda não foi criada. Copie o script SQL abaixo e execute no SQL Editor.',
          });
        } else {
          setTestResult({
            success: false,
            message: `Erro do Supabase: ${error.message} (${error.code || 'sem código'})`,
          });
        }
      } else {
        setTestResult({
          success: true,
          message: 'Conexão com o Supabase estabelecida com sucesso e tabelas detectadas!',
        });
        onConfigChanged();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao testar conexão';
      setTestResult({
        success: false,
        message: `Falha na requisição: ${msg}`,
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const handleConfirmSyncData = async () => {
    setIsSyncConfirmOpen(false);
    setIsSyncing(true);
    setSyncResult(null);
    try {
      const { dogsSynced, checkinsSynced } = await syncLocalStorageToSupabase();
      setSyncResult({
        success: true,
        message: `Sincronização concluída com sucesso: ${dogsSynced} cães e ${checkinsSynced} check-ins enviados para a nuvem.`,
      });
      setLocalCounts(getLocalStorageSummary());
      onConfigChanged();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao sincronizar dados locais.';
      setSyncResult({
        success: false,
        message: `Falha na sincronização: ${msg}`,
      });
    } finally {
      setIsSyncing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="config-sheet-title"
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
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#fffe42] text-[#07101d] flex items-center justify-center font-black">
              <Settings2 className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 id="config-sheet-title" className="font-black text-base tracking-tight text-slate-900 dark:text-white">
                Configurações & Tema
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aparência e integração com banco de dados
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Theme Section */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#07101d] border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  isDark ? 'bg-[#fffe42] text-[#07101d]' : 'bg-[#142e53] text-[#fffe42]'
                }`}
              >
                {isDark ? <Moon className="w-4 h-4 stroke-[2.5]" /> : <Sun className="w-4 h-4 stroke-[2.5]" />}
              </div>
              <div>
                <span className="font-bold text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Aparência da Tela
                </span>
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                  Modo Noturno (Alto Contraste)
                </h4>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              onClick={toggleTheme}
              className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full border-2 border-slate-300 dark:border-slate-600 transition-colors ${
                isDark ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span className="sr-only">Alternar tema claro/escuro</span>
              <span
                className={`pointer-events-none inline-flex h-6 w-6 transform rounded-full bg-white text-[#07101d] items-center justify-center transition ${
                  isDark ? 'translate-x-6' : 'translate-x-0'
                }`}
              >
                {isDark ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`p-2.5 rounded-xl border text-left text-xs font-extrabold transition ${
                theme === 'light'
                  ? 'bg-[#142e53] text-white border-[#142e53] dark:bg-[#fffe42] dark:text-[#07101d] dark:border-[#fffe42]'
                  : 'bg-white dark:bg-[#0d1c31] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              Tema Claro
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`p-2.5 rounded-xl border text-left text-xs font-extrabold transition ${
                theme === 'dark'
                  ? 'bg-emerald-500 text-[#07101d] border-emerald-500'
                  : 'bg-white dark:bg-[#0d1c31] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              Modo Escuro
            </button>
          </div>
        </div>

        {/* Supabase Status */}
        <div
          className={`p-3.5 rounded-2xl border flex items-start gap-3 bg-slate-50 dark:bg-[#07101d] ${
            isConfigured
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-amber-400 text-amber-600 dark:text-amber-300'
          }`}
        >
          {isConfigured ? (
            <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          )}
          <div>
            <p className="font-extrabold text-sm text-slate-900 dark:text-white">
              {isConfigured ? 'Supabase Conectado' : 'Operando em Modo Local'}
            </p>
            <p className="text-xs mt-0.5 text-slate-500 dark:text-slate-400">
              {isConfigured
                ? 'Dados sincronizados na nuvem em tempo real.'
                : 'Informe URL e Chave Anon abaixo para persistir na nuvem.'}
            </p>
          </div>
        </div>

        {/* Form Supabase */}
        <div className="space-y-3 text-xs sm:text-sm">
          <div>
            <label className="block font-extrabold text-slate-900 dark:text-white mb-1">SUPABASE_URL</label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://xyzproject.supabase.co"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:border-[#142e53] dark:focus:border-[#fffe42]"
            />
          </div>

          <div>
            <label className="block font-extrabold text-slate-900 dark:text-white mb-1">SUPABASE_ANON_KEY</label>
            <input
              type="password"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:border-[#142e53] dark:focus:border-[#fffe42]"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 text-[#07101d] font-black text-xs hover:bg-emerald-400 active:scale-95 transition disabled:opacity-50"
            >
              {isTesting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
              <span>Testar Conexão</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#07101d] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-800 transition"
            >
              Salvar
            </button>

            {isConfigured && (
              <button
                type="button"
                onClick={handleClear}
                className="px-3 py-2.5 rounded-xl bg-red-500 text-white font-bold text-xs ml-auto hover:bg-red-400 transition"
              >
                Desconectar
              </button>
            )}
          </div>

          {testResult && (
            <div
              className={`p-3 rounded-xl text-xs font-extrabold border bg-slate-50 dark:bg-[#07101d] ${
                testResult.success
                  ? 'text-emerald-700 dark:text-emerald-400 border-emerald-500'
                  : 'text-red-700 dark:text-red-400 border-red-500'
              }`}
            >
              {testResult.message}
            </div>
          )}
        </div>

        {/* Sincronização Manual LocalStorage -> Supabase */}
        <div className="bg-white dark:bg-[#0d1c31] p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="space-y-1">
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Sincronização de Dados Locais
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {localCounts.dogsCount} {localCounts.dogsCount === 1 ? 'cão' : 'cães'} e{' '}
              {localCounts.checkinsCount}{' '}
              {localCounts.checkinsCount === 1 ? 'check-in local' : 'check-ins locais'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsSyncConfirmOpen(true)}
            disabled={!isConfigured || isSyncing}
            className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07101d] font-black text-xs flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSyncing ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <UploadCloud className="w-4 h-4 stroke-[2.5]" />
            )}
            <span>
              {isSyncing ? 'Sincronizando...' : 'Enviar dados locais para a nuvem'}
            </span>
          </button>

          {!isConfigured && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Configure e salve as credenciais do Supabase acima para habilitar o envio.
            </p>
          )}

          {syncResult && (
            <div
              role="status"
              className={`p-3 rounded-xl text-xs font-extrabold border bg-white dark:bg-[#0d1c31] ${
                syncResult.success
                  ? 'border-emerald-500 text-emerald-700 dark:text-emerald-400'
                  : 'border-red-500 text-red-700 dark:text-red-400'
              }`}
            >
              {syncResult.message}
            </div>
          )}
        </div>

        {/* SQL Schema */}
        <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-xs text-slate-900 dark:text-white">Script SQL (dogs & checkins)</span>
            <button
              type="button"
              onClick={handleCopySql}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#fffe42] text-[#07101d] font-black text-xs"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSql ? 'Copiado!' : 'Copiar SQL'}</span>
            </button>
          </div>
          <pre className="p-3 bg-slate-50 dark:bg-zinc-950 text-emerald-800 dark:text-emerald-400 font-mono text-[11px] rounded-xl overflow-x-auto max-h-40 border border-slate-200 dark:border-slate-700 select-all">
            {SUPABASE_SQL_SCHEMA}
          </pre>
          <div className="text-right">
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-[#142e53] dark:text-[#fffe42] font-bold hover:underline"
            >
              <span>Acessar Painel Supabase</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-[#fffe42] text-[#07101d] font-black text-sm hover:bg-yellow-300 transition active:scale-95"
          >
            Concluir
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={isSyncConfirmOpen}
        title="Enviar dados locais para a nuvem"
        description={`Deseja enviar ${localCounts.dogsCount} ${
          localCounts.dogsCount === 1 ? 'cão' : 'cães'
        } e ${localCounts.checkinsCount} ${
          localCounts.checkinsCount === 1 ? 'check-in' : 'check-ins'
        } do armazenamento local para o Supabase? Registros existentes serão atualizados sem duplicação.`}
        confirmLabel="Enviar agora"
        cancelLabel="Cancelar"
        variant="primary"
        isLoading={isSyncing}
        onConfirm={handleConfirmSyncData}
        onCancel={() => setIsSyncConfirmOpen(false)}
      />
    </div>
  );
};
