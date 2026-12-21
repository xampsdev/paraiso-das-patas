import { Dog, Checkin } from '../types';
import { getSupabase, getSupabaseClient, isSupabaseConfigured } from './supabase';

const LOCAL_STORAGE_DOGS = 'creche_local_dogs_v1';
const LOCAL_STORAGE_CHECKINS = 'creche_local_checkins_v1';

const MINUTES_PER_DAY = 24 * 60;

export function formatLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateString(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map((part) => Number.parseInt(part, 10));
  if (!year || !month || !day) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  return new Date(year, month - 1, day);
}

export function shiftLocalDateString(dateStr: string, offsetDays: number): string {
  const base = parseLocalDateString(dateStr);
  const shifted = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetDays);
  return formatLocalDateString(shifted);
}

export function getTodayDateString(): string {
  // Calcula YYYY-MM-DD estritamente no fuso local do dispositivo sem conversão UTC
  const now = new Date();
  return formatLocalDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function getCurrentTimeString(): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

export function formatTimeShort(timeString: string | null | undefined): string {
  if (!timeString) return '--:--';
  const parts = timeString.split(':');
  if (parts.length >= 2) {
    return `${parts[0]}:${parts[1]}`;
  }
  return timeString;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function parseTimeToMinutes(timeString: string): number {
  const [rawH = '0', rawM = '0'] = timeString.trim().split(':');
  const h = Number.parseInt(rawH, 10);
  const m = Number.parseInt(rawM, 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function calculateDuration(horaEntrada: string, horaSaida: string | null): string {
  if (!horaEntrada) return '';

  const startMin = parseTimeToMinutes(horaEntrada);
  const endMin = horaSaida ? parseTimeToMinutes(horaSaida) : parseTimeToMinutes(getCurrentTimeString());

  let diff = endMin - startMin;
  // Normaliza cruzamento de meia-noite (ex: 23:30 -> 01:15) no intervalo [0, 1439]
  if (diff < 0) {
    diff = ((diff % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  }

  const hours = Math.floor(diff / 60);
  const minutes = diff % 60;

  if (hours === 0) return `${minutes}min`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export type DogAlertType = 'MEDICACAO' | 'ATENCAO';

const MEDICACAO_ALERT_REGEX = /remédio|remedio|medica|gotas|comprimido|\d{1,2}h/i;
const ATENCAO_ALERT_REGEX = /alérgic|alergic|reativo|cuidado|separado|foge/i;

export function parseAlerts(observacoes: string | null): Array<'MEDICACAO' | 'ATENCAO'> {
  if (!observacoes) return [];
  const alerts: Array<'MEDICACAO' | 'ATENCAO'> = [];

  if (MEDICACAO_ALERT_REGEX.test(observacoes)) {
    alerts.push('MEDICACAO');
  }
  if (ATENCAO_ALERT_REGEX.test(observacoes)) {
    alerts.push('ATENCAO');
  }

  return alerts;
}

export function normalizeSearchText(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

// Seed inicial com os dados reais da creche
function getInitialDogs(): Dog[] {
  return [
    { id: 'd1', nome: 'Zac', tutor_nome: 'Família de Zac e April', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd2', nome: 'April', tutor_nome: 'Família de Zac e April', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd3', nome: 'Zelda', tutor_nome: 'Família de Zelda e Kaisa', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd4', nome: 'Kaisa', tutor_nome: 'Família de Zelda e Kaisa', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd5', nome: 'Prince', tutor_nome: 'Família de Prince e Nenem', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd6', nome: 'Nenem', tutor_nome: 'Família de Prince e Nenem', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd7', nome: 'Nina', tutor_nome: 'Família de Nina e Zeus', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd8', nome: 'Zeus', tutor_nome: 'Família de Nina e Zeus', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd9', nome: 'Bento', tutor_nome: 'Família de Bento e Romeu', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd10', nome: 'Romeu', tutor_nome: 'Família de Bento e Romeu', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd11', nome: 'Bento', tutor_nome: 'Família de Bento e Benjamim', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd12', nome: 'Benjamim', tutor_nome: 'Família de Bento e Benjamim', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd13', nome: 'Cora', tutor_nome: 'Família de Cora e Ducke', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd14', nome: 'Ducke', tutor_nome: 'Família de Cora e Ducke', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd15', nome: 'Zoe', tutor_nome: 'Família de Zoe e Pandora', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd16', nome: 'Pandora', tutor_nome: 'Família de Zoe e Pandora', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd17', nome: 'Chanel', tutor_nome: 'Família de Chanel e Pandora', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd18', nome: 'Pandora', tutor_nome: 'Família de Chanel e Pandora', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd19', nome: 'Betina', tutor_nome: 'Família de Betina e Mavi', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd20', nome: 'Mavi', tutor_nome: 'Família de Betina e Mavi', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd21', nome: 'Ana', tutor_nome: 'Família de Ana, Bibi e Dora', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd22', nome: 'Bibi', tutor_nome: 'Família de Ana, Bibi e Dora', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd23', nome: 'Dora', tutor_nome: 'Família de Ana, Bibi e Dora', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd24', nome: 'Kyara', tutor_nome: 'Família de Kyara e Amora', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd25', nome: 'Amora', tutor_nome: 'Família de Kyara e Amora', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd26', nome: 'Ravi', tutor_nome: 'Família de Ravi e Olavo', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd27', nome: 'Olavo', tutor_nome: 'Família de Ravi e Olavo', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd28', nome: 'Lítio', tutor_nome: 'Família de Lítio e Luigi', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd29', nome: 'Luigi', tutor_nome: 'Família de Lítio e Luigi', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd30', nome: 'Café', tutor_nome: 'Família de Café e Nescau', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd31', nome: 'Nescau', tutor_nome: 'Família de Café e Nescau', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd32', nome: 'Thor (1)', tutor_nome: 'Família Trio Thor', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd33', nome: 'Thor (2)', tutor_nome: 'Família Trio Thor', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd34', nome: 'Thor (3)', tutor_nome: 'Família Trio Thor', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd35', nome: 'Ghost', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd36', nome: 'Zion', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd37', nome: 'Sancho', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd38', nome: 'Nina Fox', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd39', nome: 'Harry Raposo', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd40', nome: 'Harry Chow', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd41', nome: 'Ducke Golden', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd42', nome: 'Pluto', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd43', nome: 'Luck Cabelo', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd44', nome: 'Graxinha', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd45', nome: 'Niko Shitzu', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd46', nome: 'Nico Bull', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd47', nome: 'Fred Bull', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd48', nome: 'Jake Golden', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd49', nome: 'Cora Golden', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd50', nome: 'Luck Pitbull', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd51', nome: 'Paçoca', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd52', nome: 'Apollo Preto', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd53', nome: 'Apollo Branco', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd54', nome: 'Cathioro', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd55', nome: 'Charlie Bull', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd56', nome: 'Charlote Staff', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd57', nome: 'Luna Border', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd58', nome: 'Chica Bull', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd59', nome: 'Bartho Border', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd60', nome: 'Bartho Golden', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd61', nome: 'Bartho de Rodas', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd62', nome: 'Pipe', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd63', nome: 'Xuxa', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd64', nome: 'Anúbis', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd65', nome: 'Bolt Salsicha', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd66', nome: 'Lola Leão', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd67', nome: 'Lola Caramelo', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd68', nome: 'Lebron', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd69', nome: 'Zeus America Bully', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd70', nome: 'Cássio', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd71', nome: 'Chico Monster', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd72', nome: 'Chico Golden', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd73', nome: 'Miúxa', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd74', nome: 'Sukita', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd75', nome: 'Paulinho', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd76', nome: 'Cindy', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd77', nome: 'Rufus', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd78', nome: 'Timão', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd79', nome: 'Leka', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd80', nome: 'Nutella Macho', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd81', nome: 'Maju', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd82', nome: 'Flor', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd83', nome: 'Noah', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd84', nome: 'Bruce', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd85', nome: 'Maya Border', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd86', nome: 'Bud', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd87', nome: 'Pipoca', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd88', nome: 'Lua', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd89', nome: 'Chiara Beagle', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd90', nome: 'Julinho', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
    { id: 'd91', nome: 'Turquesa', tutor_nome: 'Tutor Padrão', telefone: '(00) 00000-0000', observacoes: '', ativo: true },
  ];
}

function getInitialCheckins(): Checkin[] {
  const checkins: Checkin[] = [];
  const dogIds = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6'];

  // Distribuir presenças dinâmicas nos últimos 7 dias (garante dados ricos em qualquer data)
  const pattern = [
    [0, 1, 2, 3],          // Hoje: 4 cães
    [0, 1, 2, 4, 5],       // Ontem: 5 cães
    [0, 1, 2, 3, 4, 5],    // -2 dias: 6 cães (Pico da semana)
    [0, 2, 4],             // -3 dias: 3 cães
    [1, 2, 3, 4, 5],       // -4 dias: 5 cães
    [0, 1, 3, 5],          // -5 dias: 4 cães
    [2, 4],                // -6 dias: 2 cães
  ];

  const now = new Date();
  pattern.forEach((indices, dayOffset) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOffset);
    const dateStr = formatLocalDateString(d);

    indices.forEach((idx, i) => {
      const dogId = dogIds[idx];
      const isToday = dayOffset === 0;
      const isCheckedOut = !isToday || i === 3;

      checkins.push({
        id: `c-seed-${dayOffset}-${idx}`,
        dog_id: dogId,
        data: dateStr,
        hora_entrada: `0${7 + (i % 3)}:${15 * (i % 4)}:00`,
        hora_saida: isCheckedOut ? `1${6 + (i % 3)}:${10 * (i % 6)}:00` : null,
        observacao_dia:
          i === 0
            ? 'Dia excelente, muito brincalhão e almoçou bem.'
            : i === 1
            ? 'Tomou medicamento e descansou no horário.'
            : null,
        created_at: d.toISOString(),
      });
    });
  });

  return checkins;
}

function isQuotaExceededError(err: unknown): boolean {
  if (typeof DOMException !== 'undefined' && err instanceof DOMException) {
    return (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014
    );
  }
  if (err && typeof err === 'object' && 'name' in err) {
    const name = String((err as { name: unknown }).name);
    return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED';
  }
  return false;
}

// Local Storage helpers
function saveLocalDogs(dogs: Dog[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_DOGS, JSON.stringify(dogs));
  } catch (err) {
    if (isQuotaExceededError(err)) {
      // Proteção de cota: remove foto_base64 apenas do cache local mantendo dados íntegros no Supabase
      try {
        const lightweightDogs = dogs.map((dog) => ({ ...dog, foto_base64: null }));
        localStorage.setItem(LOCAL_STORAGE_DOGS, JSON.stringify(lightweightDogs));
      } catch (fallbackErr) {
        console.warn('Cota do localStorage excedida mesmo sem fotos no cache de cães:', fallbackErr);
      }
      return;
    }
    console.warn('Falha ao gravar cães no localStorage:', err);
  }
}

function getLocalDogs(): Dog[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(LOCAL_STORAGE_DOGS);
  if (!raw) {
    const initial = getInitialDogs();
    saveLocalDogs(initial);
    return initial;
  }
  try {
    const parsed = JSON.parse(raw);
    // Refaz seed caso o array salvo no localStorage esteja vazio ou inválido
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const initial = getInitialDogs();
      saveLocalDogs(initial);
      return initial;
    }
    return parsed as Dog[];
  } catch {
    const initial = getInitialDogs();
    saveLocalDogs(initial);
    return initial;
  }
}

function saveLocalCheckins(checkins: Checkin[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_CHECKINS, JSON.stringify(checkins));
  } catch (err) {
    if (isQuotaExceededError(err)) {
      // Fallback 1: remove foto_pertences_base64 apenas do cache local (mantém no Supabase)
      try {
        const withoutBelongingsPhoto = checkins.map((c) => ({
          ...c,
          foto_pertences_base64: null,
        }));
        localStorage.setItem(LOCAL_STORAGE_CHECKINS, JSON.stringify(withoutBelongingsPhoto));
      } catch {
        // Fallback 2: se ainda estourar cota, remove ambas as fotos do cache local
        try {
          const lightweightCheckins = checkins.map((c) => ({
            ...c,
            foto_base64: undefined,
            foto_pertences_base64: null,
          }));
          localStorage.setItem(LOCAL_STORAGE_CHECKINS, JSON.stringify(lightweightCheckins));
        } catch (fallbackErr) {
          console.warn('Cota do localStorage excedida no cache de check-ins:', fallbackErr);
        }
      }
      return;
    }
    console.warn('Falha ao gravar check-ins no localStorage:', err);
  }
}

function getLocalCheckins(): Checkin[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(LOCAL_STORAGE_CHECKINS);
  if (!raw) {
    const initial = getInitialCheckins();
    saveLocalCheckins(initial);
    return initial;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return getInitialCheckins();
  }
}

// ==========================================
// DATA SERVICE API
// ==========================================

export async function fetchAllDogs(): Promise<Dog[]> {
  const supabase = getSupabase();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('dogs')
        .select('*')
        .order('nome', { ascending: true });

      if (error) throw error;
      if (data) {
        return (data as Dog[]).map((d) => ({
          ...d,
          raca: d.raca?.trim() || null,
          foto_base64: d.foto_base64 || null,
        }));
      }
    } catch (err) {
      console.warn('Erro ao buscar cães do Supabase, usando local:', err);
    }
  }

  // Fallback to local (compatível com registros legados sem a propriedade raca)
  const dogs = getLocalDogs().map((d) => ({
    ...d,
    raca: d.raca?.trim() || null,
    foto_base64: d.foto_base64 || null,
  }));
  return dogs.sort((a, b) => a.nome.localeCompare(b.nome));
}

export async function createDog(dogData: Omit<Dog, 'id' | 'created_at'>): Promise<Dog> {
  const payload = {
    nome: dogData.nome,
    raca: dogData.raca?.trim() || null,
    tutor_nome: dogData.tutor_nome,
    telefone: dogData.telefone,
    observacoes: dogData.observacoes || null,
    ativo: dogData.ativo ?? true,
    foto_base64: dogData.foto_base64 || null,
  };

  const supabase = getSupabase();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('dogs')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;
      if (data) return data as Dog;
    } catch (err) {
      console.warn('Erro ao criar cão no Supabase, salvando local:', err);
    }
  }

  // Fallback local
  const newDog: Dog = {
    ...payload,
    id: 'local_' + Math.random().toString(36).substring(2, 9),
    created_at: new Date().toISOString(),
  };

  const current = getLocalDogs();
  current.unshift(newDog);
  saveLocalDogs(current);
  return newDog;
}

export async function updateDog(id: string, updates: Partial<Dog>): Promise<Dog> {
  const sanitizedUpdates: Partial<Dog> = {
    ...updates,
    ...(updates.raca !== undefined ? { raca: updates.raca?.trim() || null } : {}),
    ...(updates.foto_base64 !== undefined ? { foto_base64: updates.foto_base64 || null } : {}),
  };

  const supabase = getSupabase();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('dogs')
        .update(sanitizedUpdates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (data) return data as Dog;
    } catch (err) {
      console.warn('Erro ao atualizar cão no Supabase, salvando local:', err);
    }
  }

  const current = getLocalDogs();
  const index = current.findIndex((d) => d.id === id);
  if (index >= 0) {
    current[index] = { ...current[index], ...sanitizedUpdates };
    saveLocalDogs(current);
    return current[index];
  }
  throw new Error('Cão não encontrado');
}

export async function deleteDog(id: string): Promise<boolean> {
  const supabase = getSupabase();
  if (supabase) {
    try {
      const { error } = await supabase.from('dogs').delete().eq('id', id);
      if (error) throw error;
      return true;
    } catch (err) {
      console.warn('Erro ao deletar cão no Supabase:', err);
    }
  }

  const current = getLocalDogs();
  const filtered = current.filter((d) => d.id !== id);
  saveLocalDogs(filtered);

  // Também limpa checkins associados localmente
  const checkins = getLocalCheckins().filter((c) => c.dog_id !== id);
  saveLocalCheckins(checkins);

  return true;
}

function normalizeCheckinRecord(checkin: Checkin): Checkin {
  return {
    ...checkin,
    is_hotel: Boolean(checkin.is_hotel),
    foto_pertences_base64: checkin.foto_pertences_base64 || null,
  };
}

export async function fetchCheckinsByDate(dateStr: string): Promise<Checkin[]> {
  const supabase = getSupabase();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('checkins')
        .select('*, dog:dogs(*)')
        .eq('data', dateStr)
        .order('hora_entrada', { ascending: false });

      if (error) throw error;
      if (data) return (data as Checkin[]).map(normalizeCheckinRecord);
    } catch (err) {
      console.warn('Erro ao buscar checkins do Supabase, usando local:', err);
    }
  }

  // Fallback local
  const checkins = getLocalCheckins();
  const dogs = getLocalDogs();
  const dogMap = new Map(dogs.map((d) => [d.id, d]));

  const filtered = checkins
    .filter((c) => c.data === dateStr)
    .map((c) =>
      normalizeCheckinRecord({
        ...c,
        dog: dogMap.get(c.dog_id),
      })
    );

  return filtered.sort((a, b) => b.hora_entrada.localeCompare(a.hora_entrada));
}

export interface CreateCheckinOptions {
  dataDate?: string;
  horaEntrada?: string;
  observacaoDia?: string | null;
  isHotel?: boolean;
  fotoPertencesBase64?: string | null;
}

export async function createCheckin(
  dogId: string,
  optionsOrDate?: CreateCheckinOptions | string,
  horaEntrada?: string,
  observacaoDia?: string
): Promise<Checkin> {
  const options: CreateCheckinOptions =
    typeof optionsOrDate === 'object' && optionsOrDate !== null
      ? optionsOrDate
      : {
          dataDate: optionsOrDate,
          horaEntrada,
          observacaoDia,
        };

  const date = options.dataDate || getTodayDateString();
  const time = options.horaEntrada || getCurrentTimeString();
  const isHotel = Boolean(options.isHotel);

  const payload = {
    dog_id: dogId,
    data: date,
    hora_entrada: time,
    hora_saida: null,
    observacao_dia: options.observacaoDia?.trim() || null,
    is_hotel: isHotel,
    foto_pertences_base64: isHotel ? options.fotoPertencesBase64 || null : null,
  };

  const supabase = getSupabase();
  if (supabase) {
    try {
      // Barreira de unicidade no backend: impede múltiplos check-ins do mesmo cão na mesma data
      const { data: existing, error: lookupError } = await supabase
        .from('checkins')
        .select('id')
        .eq('dog_id', dogId)
        .eq('data', date)
        .limit(1);

      if (lookupError) throw lookupError;
      if (existing && existing.length > 0) {
        throw new ValidationError('Este cão já possui check-in registrado na data atual.');
      }

      const { data, error } = await supabase
        .from('checkins')
        .insert([payload])
        .select('*, dog:dogs(*)')
        .single();

      if (error) throw error;
      if (data) return normalizeCheckinRecord(data as Checkin);
    } catch (err) {
      if (err instanceof ValidationError) throw err;
      console.warn('Erro ao criar checkin no Supabase, salvando local:', err);
    }
  }

  // Barreira de unicidade no LocalStorage (creche_local_checkins_v1)
  const current = getLocalCheckins();
  const alreadyCheckedIn = current.some((c) => c.dog_id === dogId && c.data === date);
  if (alreadyCheckedIn) {
    throw new ValidationError('Este cão já possui check-in registrado na data atual.');
  }

  const dogs = getLocalDogs();
  const dog = dogs.find((d) => d.id === dogId);
  const newCheckin: Checkin = normalizeCheckinRecord({
    id: 'chk_' + Math.random().toString(36).substring(2, 9),
    ...payload,
    dog,
    created_at: new Date().toISOString(),
  });

  current.unshift(newCheckin);
  saveLocalCheckins(current);
  return newCheckin;
}

export async function performCheckout(
  checkinId: string,
  horaSaida?: string,
  observacaoDia?: string,
  fotoBase64?: string
): Promise<Checkin> {
  const time = horaSaida || getCurrentTimeString();
  const exitMinutes = parseTimeToMinutes(time);

  const supabase = getSupabase();
  if (supabase) {
    try {
      const { data: existing, error: lookupError } = await supabase
        .from('checkins')
        .select('hora_entrada')
        .eq('id', checkinId)
        .single();

      if (lookupError) throw lookupError;
      if (existing && exitMinutes < parseTimeToMinutes(existing.hora_entrada)) {
        throw new ValidationError('A hora de saída não pode ser anterior à hora de entrada.');
      }

      const updateData: { hora_saida: string; observacao_dia?: string; foto_base64?: string } = {
        hora_saida: time,
      };
      if (observacaoDia !== undefined) {
        updateData.observacao_dia = observacaoDia;
      }
      if (fotoBase64 !== undefined) {
        updateData.foto_base64 = fotoBase64;
      }

      const { data, error } = await supabase
        .from('checkins')
        .update(updateData)
        .eq('id', checkinId)
        .select('*, dog:dogs(*)')
        .single();

      if (error) throw error;
      if (data) return data as Checkin;
    } catch (err) {
      if (err instanceof ValidationError) throw err;
      console.warn('Erro ao realizar checkout no Supabase, atualizando local:', err);
    }
  }

  // Local fallback (creche_local_checkins_v1)
  const current = getLocalCheckins();
  const index = current.findIndex((c) => c.id === checkinId);
  if (index >= 0) {
    if (exitMinutes < parseTimeToMinutes(current[index].hora_entrada)) {
      throw new ValidationError('A hora de saída não pode ser anterior à hora de entrada.');
    }

    current[index] = {
      ...current[index],
      hora_saida: time,
      observacao_dia: observacaoDia !== undefined ? observacaoDia : current[index].observacao_dia,
      ...(fotoBase64 !== undefined ? { foto_base64: fotoBase64 } : {}),
    };
    saveLocalCheckins(current);
    const dogs = getLocalDogs();
    current[index].dog = dogs.find((d) => d.id === current[index].dog_id);
    return current[index];
  }

  throw new Error('Checkin não encontrado');
}

export async function updateCheckin(
  checkinId: string,
  updates: Partial<Checkin>
): Promise<Checkin> {
  const supabase = getSupabase();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('checkins')
        .update(updates)
        .eq('id', checkinId)
        .select('*, dog:dogs(*)')
        .single();

      if (error) throw error;
      if (data) return data as Checkin;
    } catch (err) {
      console.warn('Erro ao atualizar checkin no Supabase:', err);
    }
  }

  const current = getLocalCheckins();
  const index = current.findIndex((c) => c.id === checkinId);
  if (index >= 0) {
    current[index] = { ...current[index], ...updates };
    saveLocalCheckins(current);
    const dogs = getLocalDogs();
    current[index].dog = dogs.find((d) => d.id === current[index].dog_id);
    return current[index];
  }
  throw new Error('Checkin não encontrado');
}

export async function deleteCheckin(checkinId: string): Promise<boolean> {
  const supabase = getSupabase();
  if (supabase) {
    try {
      const { error } = await supabase.from('checkins').delete().eq('id', checkinId);
      if (error) throw error;
      return true;
    } catch (err) {
      console.warn('Erro ao deletar checkin no Supabase:', err);
    }
  }

  const current = getLocalCheckins();
  const filtered = current.filter((c) => c.id !== checkinId);
  saveLocalCheckins(filtered);
  return true;
}

const UPSERT_BATCH_SIZE = 50;

function safeParseLocalArray<T>(storageKey: string): T[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(storageKey);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function getLocalStorageSummary(): { dogsCount: number; checkinsCount: number } {
  const dogs = safeParseLocalArray<Dog>(LOCAL_STORAGE_DOGS);
  const checkins = safeParseLocalArray<Checkin>(LOCAL_STORAGE_CHECKINS);
  return {
    dogsCount: dogs.length,
    checkinsCount: checkins.length,
  };
}

function getCheckinCompletenessScore(checkin: Checkin): number {
  let score = 0;
  if (checkin.hora_saida) score += 4;
  if (checkin.foto_base64) score += 2;
  if (checkin.foto_pertences_base64) score += 2;
  if (checkin.is_hotel) score += 1;
  if (checkin.observacao_dia) score += 1;
  return score;
}

export async function syncLocalStorageToSupabase(): Promise<{
  dogsSynced: number;
  checkinsSynced: number;
}> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase não está configurado. Preencha URL e Anon Key antes de sincronizar.');
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Não foi possível inicializar o cliente do Supabase.');
  }

  const localDogs = safeParseLocalArray<Dog>(LOCAL_STORAGE_DOGS);
  const localCheckins = safeParseLocalArray<Checkin>(LOCAL_STORAGE_CHECKINS);

  // Passo A: Deduplica cães locais por id e sanitiza estritamente as colunas da tabela dogs
  const dogsById = new Map<string, Dog>();
  for (const dog of localDogs) {
    if (!dog || typeof dog.id !== 'string' || !dog.id.trim()) continue;
    dogsById.set(dog.id.trim(), dog);
  }

  const nowIso = new Date().toISOString();
  const sanitizedDogs = Array.from(dogsById.values()).map((d) => ({
    id: d.id.trim(),
    nome: d.nome,
    raca: d.raca?.trim() || null,
    tutor_nome: d.tutor_nome,
    telefone: d.telefone,
    observacoes: d.observacoes || null,
    ativo: d.ativo ?? true,
    foto_base64: d.foto_base64 || null,
    created_at: d.created_at || nowIso,
  }));

  let dogsSynced = 0;
  for (let i = 0; i < sanitizedDogs.length; i += UPSERT_BATCH_SIZE) {
    const batch = sanitizedDogs.slice(i, i + UPSERT_BATCH_SIZE);
    const { error } = await supabase.from('dogs').upsert(batch, { onConflict: 'id' });
    if (error) {
      throw new Error(error.message);
    }
    dogsSynced += batch.length;
  }

  // Passo B: Somente após sucesso de dogs, garante integridade de FK para checkins
  const validDogIds = new Set<string>(sanitizedDogs.map((d) => d.id));
  const missingDogIds = Array.from(
    new Set(
      localCheckins
        .map((c) => (typeof c?.dog_id === 'string' ? c.dog_id.trim() : ''))
        .filter((id) => Boolean(id) && !validDogIds.has(id))
    )
  );

  for (let i = 0; i < missingDogIds.length; i += UPSERT_BATCH_SIZE) {
    const idBatch = missingDogIds.slice(i, i + UPSERT_BATCH_SIZE);
    const { data: remoteDogs, error: lookupError } = await supabase
      .from('dogs')
      .select('id')
      .in('id', idBatch);

    if (lookupError) {
      throw new Error(lookupError.message);
    }
    remoteDogs?.forEach((row: { id: string }) => {
      if (row.id) validDogIds.add(row.id);
    });
  }

  // Deduplica por (dog_id, data) mantendo o registro mais completo/recente para evitar colisão no mesmo batch
  const checkinsByCompositeKey = new Map<string, Checkin>();
  for (const checkin of localCheckins) {
    if (
      !checkin ||
      typeof checkin.id !== 'string' ||
      !checkin.id.trim() ||
      typeof checkin.dog_id !== 'string' ||
      !checkin.dog_id.trim() ||
      !checkin.data ||
      !checkin.hora_entrada
    ) {
      continue;
    }

    const dogId = checkin.dog_id.trim();
    if (!validDogIds.has(dogId)) continue;

    const compositeKey = `${dogId}|${checkin.data}`;
    const existing = checkinsByCompositeKey.get(compositeKey);
    if (!existing) {
      checkinsByCompositeKey.set(compositeKey, checkin);
      continue;
    }

    const existingScore = getCheckinCompletenessScore(existing);
    const candidateScore = getCheckinCompletenessScore(checkin);
    const existingTs = existing.created_at ? Date.parse(existing.created_at) : 0;
    const candidateTs = checkin.created_at ? Date.parse(checkin.created_at) : 0;

    if (candidateScore > existingScore || (candidateScore === existingScore && candidateTs >= existingTs)) {
      checkinsByCompositeKey.set(compositeKey, checkin);
    }
  }

  // Sanitização estrita (remove propriedades aninhadas de UI como checkin.dog)
  const sanitizedCheckins = Array.from(checkinsByCompositeKey.values()).map((c) => ({
    id: c.id.trim(),
    dog_id: c.dog_id.trim(),
    data: c.data,
    hora_entrada: c.hora_entrada,
    hora_saida: c.hora_saida || null,
    observacao_dia: c.observacao_dia || null,
    foto_base64: c.foto_base64 || null,
    is_hotel: Boolean(c.is_hotel),
    foto_pertences_base64: c.foto_pertences_base64 || null,
    created_at: c.created_at || nowIso,
  }));

  let checkinsSynced = 0;
  for (let i = 0; i < sanitizedCheckins.length; i += UPSERT_BATCH_SIZE) {
    const batch = sanitizedCheckins.slice(i, i + UPSERT_BATCH_SIZE);
    const { error } = await supabase
      .from('checkins')
      .upsert(batch, { onConflict: 'dog_id,data' });
    if (error) {
      throw new Error(error.message);
    }
    checkinsSynced += batch.length;
  }

  return { dogsSynced, checkinsSynced };
}

export async function syncLocalToSupabase(): Promise<{ dogsCount: number; checkinsCount: number }> {
  const { dogsSynced, checkinsSynced } = await syncLocalStorageToSupabase();
  return { dogsCount: dogsSynced, checkinsCount: checkinsSynced };
}

export interface DailyAttendanceStat {
  date: string;
  dayLabel: string;
  weekday: string;
  fullWeekday: string;
  count: number;
  isPeak: boolean;
  isToday: boolean;
}

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEKDAY_FULL = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export async function fetchLast7DaysAttendance(
  referenceDateStr?: string
): Promise<DailyAttendanceStat[]> {
  const todayStr = getTodayDateString();
  const refDate = parseLocalDateString(referenceDateStr || todayStr);
  const refYear = refDate.getFullYear();
  const refMonth = refDate.getMonth();
  const refDay = refDate.getDate();

  // Gera janela cronológica [d-6 .. d] via calendário local (imune a deslocamento UTC/DST)
  const dateList: { dateStr: string; dateObj: Date }[] = [];
  for (let i = 6; i >= 0; i--) {
    const dateObj = new Date(refYear, refMonth, refDay - i);
    dateList.push({ dateStr: formatLocalDateString(dateObj), dateObj });
  }

  const startDateStr = dateList[0].dateStr;
  const endDateStr = dateList[dateList.length - 1].dateStr;

  const countMap = new Map<string, number>();
  dateList.forEach(({ dateStr }) => countMap.set(dateStr, 0));

  const supabase = getSupabase();
  let fetchedFromSupabase = false;

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('checkins')
        .select('id, dog_id, data')
        .gte('data', startDateStr)
        .lte('data', endDateStr);

      if (!error && data) {
        fetchedFromSupabase = true;
        data.forEach((chk: { data: string }) => {
          const current = countMap.get(chk.data);
          if (current !== undefined) {
            countMap.set(chk.data, current + 1);
          }
        });
      }
    } catch (err) {
      console.warn('Erro ao buscar histórico de 7 dias no Supabase, usando local:', err);
    }
  }

  if (!fetchedFromSupabase) {
    const local = getLocalCheckins();
    local.forEach((chk) => {
      const current = countMap.get(chk.data);
      if (current !== undefined) {
        countMap.set(chk.data, current + 1);
      }
    });
  }

  let maxCount = 0;
  countMap.forEach((cnt) => {
    if (cnt > maxCount) maxCount = cnt;
  });

  return dateList.map(({ dateStr, dateObj }) => {
    const count = countMap.get(dateStr) ?? 0;
    const day = String(dateObj.getDate()).padStart(2, '0');
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dayOfWeekIdx = dateObj.getDay();

    return {
      date: dateStr,
      dayLabel: `${day}/${month}`,
      weekday: WEEKDAY_SHORT[dayOfWeekIdx],
      fullWeekday: WEEKDAY_FULL[dayOfWeekIdx],
      count,
      isPeak: maxCount > 0 && count === maxCount,
      isToday: dateStr === todayStr,
    };
  });
}

export interface HeatmapDayColumn {
  date: string;
  dayLabel: string;
  weekday: string;
  isToday: boolean;
}

export interface HeatmapCell {
  date: string;
  hour: number;
  count: number;
}

export interface HeatmapPeakSlot {
  date: string;
  dayLabel: string;
  weekday: string;
  hour: number;
  count: number;
}

export interface HeatmapData {
  days: HeatmapDayColumn[];
  hours: number[];
  matrix: Record<string, Record<number, number>>;
  cells: HeatmapCell[];
  maxCount: number;
  peakSlot: HeatmapPeakSlot | null;
}

const HEATMAP_START_HOUR = 7;
const HEATMAP_END_HOUR = 18;

export async function fetchRecentCheckins(
  days: number = 7,
  referenceDateStr?: string
): Promise<Checkin[]> {
  const safeDays = Math.max(1, Math.floor(days));
  const todayStr = getTodayDateString();
  const refDate = parseLocalDateString(referenceDateStr || todayStr);
  const startDate = new Date(
    refDate.getFullYear(),
    refDate.getMonth(),
    refDate.getDate() - (safeDays - 1)
  );
  const startDateStr = formatLocalDateString(startDate);
  const endDateStr = formatLocalDateString(refDate);

  const supabase = getSupabase();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('checkins')
        .select('id, dog_id, data, hora_entrada, hora_saida, observacao_dia')
        .gte('data', startDateStr)
        .lte('data', endDateStr);

      if (!error && data) {
        return data as Checkin[];
      }
    } catch (err) {
      console.warn('Erro ao buscar check-ins recentes no Supabase, usando local:', err);
    }
  }

  const local = getLocalCheckins();
  return local.filter((chk) => chk.data >= startDateStr && chk.data <= endDateStr);
}

export function generateHeatmapData(checkins: Checkin[], days: number = 7): HeatmapData {
  const safeDays = Math.max(1, Math.floor(days));
  const todayStr = getTodayDateString();
  const todayDate = parseLocalDateString(todayStr);
  const nowMinutes = parseTimeToMinutes(getCurrentTimeString());

  const hours: number[] = [];
  for (let h = HEATMAP_START_HOUR; h <= HEATMAP_END_HOUR; h++) {
    hours.push(h);
  }

  const dayColumns: HeatmapDayColumn[] = [];
  const matrix: Record<string, Record<number, number>> = {};

  for (let i = safeDays - 1; i >= 0; i--) {
    const dateObj = new Date(
      todayDate.getFullYear(),
      todayDate.getMonth(),
      todayDate.getDate() - i
    );
    const dateStr = formatLocalDateString(dateObj);
    const dd = String(dateObj.getDate()).padStart(2, '0');
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');

    dayColumns.push({
      date: dateStr,
      dayLabel: `${dd}/${mm}`,
      weekday: WEEKDAY_SHORT[dateObj.getDay()],
      isToday: dateStr === todayStr,
    });

    const hourRow: Record<number, number> = {};
    hours.forEach((h) => {
      hourRow[h] = 0;
    });
    matrix[dateStr] = hourRow;
  }

  checkins.forEach((chk) => {
    const dayBucket = matrix[chk.data];
    if (!dayBucket || !chk.hora_entrada) return;

    const entryMinutes = parseTimeToMinutes(chk.hora_entrada);
    // Se hora_saida for nula, assume presença até o momento atual (ou fim do dia se data anterior)
    const exitMinutes = chk.hora_saida
      ? parseTimeToMinutes(chk.hora_saida)
      : chk.data === todayStr
      ? nowMinutes
      : MINUTES_PER_DAY;

    hours.forEach((hour) => {
      const slotMinutes = hour * 60;
      if (entryMinutes <= slotMinutes && exitMinutes > slotMinutes) {
        dayBucket[hour] += 1;
      }
    });
  });

  const cells: HeatmapCell[] = [];
  let maxCount = 0;
  let peakSlot: HeatmapPeakSlot | null = null;

  dayColumns.forEach((col) => {
    hours.forEach((hour) => {
      const count = matrix[col.date][hour];
      cells.push({ date: col.date, hour, count });
      if (count > maxCount) {
        maxCount = count;
        peakSlot = {
          date: col.date,
          dayLabel: col.dayLabel,
          weekday: col.weekday,
          hour,
          count,
        };
      }
    });
  });

  return {
    days: dayColumns,
    hours,
    matrix,
    cells,
    maxCount,
    peakSlot,
  };
}

