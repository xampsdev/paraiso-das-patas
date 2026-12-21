import { createClient, SupabaseClient } from '@supabase/supabase-js';

const STORAGE_KEY_URL = 'creche_supabase_url';
const STORAGE_KEY_KEY = 'creche_supabase_anon_key';

interface SupabaseSingletonState {
  key: string;
  client: SupabaseClient;
}

const GLOBAL_SINGLETON_SYMBOL = Symbol.for('creche_canina.supabase_singleton');

function getGlobalSingleton(): SupabaseSingletonState | null {
  const store = globalThis as Record<symbol, SupabaseSingletonState | null | undefined>;
  return store[GLOBAL_SINGLETON_SYMBOL] ?? null;
}

function setGlobalSingleton(state: SupabaseSingletonState | null) {
  const store = globalThis as Record<symbol, SupabaseSingletonState | null | undefined>;
  const previous = store[GLOBAL_SINGLETON_SYMBOL];
  if (previous && previous.client !== state?.client) {
    // Encerra canais Realtime da instância anterior antes de descartá-la
    void previous.client.removeAllChannels();
  }
  store[GLOBAL_SINGLETON_SYMBOL] = state;
}

export function normalizeSupabaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    return new URL(trimmed).origin;
  } catch {
    return trimmed.replace(/\/rest\/v1\/?.*$/i, '').replace(/\/+$/, '');
  }
}

export function getStoredSupabaseConfig(): { url: string; anonKey: string } {
  const envUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL || '');
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

  const rawLocalUrl = (typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY_URL) : '') || '';
  const localUrl = normalizeSupabaseUrl(rawLocalUrl);
  const localKey = ((typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY_KEY) : '') || '').trim();

  // Autocorreção de URLs legadas salvas com path (ex: /rest/v1) no localStorage
  if (typeof window !== 'undefined' && rawLocalUrl && localUrl && rawLocalUrl !== localUrl) {
    localStorage.setItem(STORAGE_KEY_URL, localUrl);
  }

  return {
    url: localUrl || envUrl,
    anonKey: localKey || envKey,
  };
}

export function saveStoredSupabaseConfig(url: string, anonKey: string) {
  if (typeof window !== 'undefined') {
    const normalizedUrl = normalizeSupabaseUrl(url);
    const trimmedKey = anonKey.trim();
    const nextCacheKey = `${normalizedUrl}::${trimmedKey}`;

    localStorage.setItem(STORAGE_KEY_URL, normalizedUrl);
    localStorage.setItem(STORAGE_KEY_KEY, trimmedKey);

    // Só invalida o singleton se as credenciais realmente mudaram
    const existing = getGlobalSingleton();
    if (existing && existing.key !== nextCacheKey) {
      setGlobalSingleton(null);
    }
  }
}

export function clearStoredSupabaseConfig() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY_URL);
    localStorage.removeItem(STORAGE_KEY_KEY);
    setGlobalSingleton(null);
  }
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getStoredSupabaseConfig();
  return (
    Boolean(url) &&
    /^https?:\/\//i.test(url) &&
    !url.includes('xyzcompany') &&
    !url.includes('your-project') &&
    Boolean(anonKey) &&
    anonKey.length > 20
  );
}

export function getSupabase(): SupabaseClient | null {
  const { url, anonKey } = getStoredSupabaseConfig();
  const normalizedUrl = normalizeSupabaseUrl(url);
  if (!normalizedUrl || !anonKey || !isSupabaseConfigured()) {
    return null;
  }

  const cacheKey = `${normalizedUrl}::${anonKey}`;
  const existing = getGlobalSingleton();
  if (existing && existing.key === cacheKey) {
    return existing.client;
  }

  try {
    const client = createClient(normalizedUrl, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    setGlobalSingleton({ key: cacheKey, client });
    return client;
  } catch (error) {
    console.error('Falha ao inicializar cliente Supabase:', error);
    return null;
  }
}

export const getSupabaseClient = getSupabase;

export async function testSupabaseConnection(
  urlInput: string,
  keyInput: string
): Promise<{ success: boolean; message: string; normalizedUrl: string }> {
  const normalizedUrl = normalizeSupabaseUrl(urlInput);
  const trimmedKey = keyInput.trim();

  if (
    !normalizedUrl ||
    !/^https?:\/\//i.test(normalizedUrl) ||
    normalizedUrl.includes('xyzcompany') ||
    normalizedUrl.includes('your-project') ||
    !trimmedKey ||
    trimmedKey.length <= 20
  ) {
    return {
      success: false,
      message: 'Preencha uma SUPABASE_URL válida (https://...) e uma SUPABASE_ANON_KEY válida.',
      normalizedUrl,
    };
  }

  try {
    const cacheKey = `${normalizedUrl}::${trimmedKey}`;
    const existing = getGlobalSingleton();
    const client =
      existing && existing.key === cacheKey
        ? existing.client
        : createClient(normalizedUrl, trimmedKey, {
            auth: {
              persistSession: false,
              autoRefreshToken: false,
              detectSessionInUrl: false,
            },
          });

    // Usa GET simples (sem head: true) para receber corpo JSON completo em erros HTTP/PostgREST
    const { error, status, statusText } = await client.from('dogs').select('id').limit(1);

    if (error) {
      const httpStatus = [status ? `HTTP ${status}` : '', statusText || '']
        .filter(Boolean)
        .join(' ');
      const parts: string[] = [];
      if (httpStatus) parts.push(httpStatus);
      if (error.code) parts.push(`Código: ${error.code}`);
      if (error.message) parts.push(`Mensagem: ${error.message}`);
      if (error.details) parts.push(`Detalhes: ${error.details}`);
      if (error.hint) parts.push(`Dica: ${error.hint}`);

      const diagnostic =
        parts.length > 0 ? parts.join(' | ') : 'Resposta de erro sem detalhes retornada pelo Supabase.';

      return {
        success: false,
        message: `Erro do Supabase (${diagnostic})`,
        normalizedUrl,
      };
    }

    const okStatus = [status ? `HTTP ${status}` : 'HTTP 200', statusText || '']
      .filter(Boolean)
      .join(' ');
    return {
      success: true,
      message: `Conexão com o Supabase estabelecida com sucesso (${okStatus}) e tabela "dogs" detectada!`,
      normalizedUrl,
    };
  } catch (err: unknown) {
    const errorDetail = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      message: `Falha de rede/DNS/CORS ao acessar ${normalizedUrl}: ${errorDetail}`,
      normalizedUrl,
    };
  }
}

export const SUPABASE_SQL_SCHEMA = `-- Cole este script no SQL Editor do seu projeto Supabase:

-- 1. Criação da tabela "dogs"
CREATE TABLE IF NOT EXISTS public.dogs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL,
  raca TEXT,
  tutor_nome TEXT NOT NULL,
  telefone TEXT NOT NULL,
  observacoes TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  foto_base64 TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Caso a tabela dogs já exista, garante as colunas raca e foto_base64
ALTER TABLE public.dogs ADD COLUMN IF NOT EXISTS raca TEXT;
ALTER TABLE public.dogs ADD COLUMN IF NOT EXISTS foto_base64 TEXT;

-- 2. Criação da tabela "checkins"
CREATE TABLE IF NOT EXISTS public.checkins (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  dog_id UUID NOT NULL REFERENCES public.dogs(id) ON DELETE CASCADE,
  data DATE NOT NULL DEFAULT CURRENT_DATE,
  hora_entrada TIME NOT NULL DEFAULT CURRENT_TIME,
  hora_saida TIME,
  observacao_dia TEXT,
  foto_base64 TEXT,
  is_hotel BOOLEAN NOT NULL DEFAULT false,
  foto_pertences_base64 TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Caso a tabela checkins já exista, garante as colunas de foto e hotel/pertences
ALTER TABLE public.checkins ADD COLUMN IF NOT EXISTS foto_base64 TEXT;
ALTER TABLE public.checkins ADD COLUMN IF NOT EXISTS is_hotel BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.checkins ADD COLUMN IF NOT EXISTS foto_pertences_base64 TEXT;

-- 3. Índices de performance
CREATE INDEX IF NOT EXISTS idx_checkins_data ON public.checkins(data);
CREATE INDEX IF NOT EXISTS idx_checkins_dog_id ON public.checkins(dog_id);
CREATE INDEX IF NOT EXISTS idx_checkins_dog_data ON public.checkins(dog_id, data);
CREATE INDEX IF NOT EXISTS idx_dogs_ativo ON public.dogs(ativo);
CREATE INDEX IF NOT EXISTS idx_dogs_nome ON public.dogs(nome);

-- 4. Habilitar Row Level Security (RLS)
ALTER TABLE public.dogs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkins ENABLE ROW LEVEL SECURITY;

-- 5. Políticas de acesso livre via anon_key (app operacional interno da creche)
CREATE POLICY "Permitir leitura total para anon" ON public.dogs FOR SELECT USING (true);
CREATE POLICY "Permitir inserção total para anon" ON public.dogs FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualização total para anon" ON public.dogs FOR UPDATE USING (true);
CREATE POLICY "Permitir exclusão total para anon" ON public.dogs FOR DELETE USING (true);

CREATE POLICY "Permitir leitura de checkins" ON public.checkins FOR SELECT USING (true);
CREATE POLICY "Permitir inserção de checkins" ON public.checkins FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualização de checkins" ON public.checkins FOR UPDATE USING (true);
CREATE POLICY "Permitir exclusão de checkins" ON public.checkins FOR DELETE USING (true);

-- 6. Habilitar Realtime para checkins (opcional mas recomendado)
ALTER PUBLICATION supabase_realtime ADD TABLE public.dogs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.checkins;
`;
