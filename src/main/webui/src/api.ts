export interface Look { body: number; color: number; face: number }

export interface Player {
  id: string; name: string; look: Look; connected: boolean; answered: boolean;
  score: number; rank: number; previousRank: number; streak: number; gain: number; right: boolean;
}
export interface Me extends Player { token: string; choice: number | null; power: number }

export type Phase = 'LOBBY' | 'GET_READY' | 'ANSWERING' | 'REVEAL' | 'SCOREBOARD' | 'PODIUM';

export interface RoomState {
  t: 'state'; role: 'host' | 'player'; code: string; title: string; phase: Phase;
  remainingMs: number; totalMs: number; index: number; total: number; doublePoints: boolean; playerCount: number;
  question?: { text: string; answers?: string[]; correct?: number[]; fact?: string | null };
  players?: Player[]; answered?: number; counts?: number[]; debug?: boolean; me?: Me;
  /** Local clock time at which the phase ends; added on arrival so device clocks don't matter. */
  endsAt: number;
}
export interface RoomError { t: 'error'; reason: string; text: string }

export interface QuizSummary { id: number; title: string; emoji: string; questionCount: number; mine: boolean }
export interface Question { text: string; answers: string[]; correct: number[]; seconds: number; fact: string | null }
export interface Draft { title: string; emoji: string; questions: Question[] }

/** crypto.randomUUID only exists on https and localhost, and phones join over plain http. */
function randomToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

function owner() {
  let token = localStorage.getItem('blurtzy.owner');
  if (!token) {
    token = randomToken();
    localStorage.setItem('blurtzy.owner', token);
  }
  return token;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'X-Blurtzy-Owner': owner(), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} failed with ${res.status}`);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const api = {
  quizzes: () => call<QuizSummary[]>('GET', '/quizzes'),
  quiz: (id: string) => call<Draft>('GET', `/quizzes/${id}`),
  save: (draft: Draft, id?: string) =>
    id ? call<QuizSummary>('PUT', `/quizzes/${id}`, draft) : call<QuizSummary>('POST', '/quizzes', draft),
  remove: (id: string) => call<void>('DELETE', `/quizzes/${id}`),
  open: (quizId: number) => call<{ code: string; hostKey: string; joinBase: string }>('POST', '/games', { quizId }),
  exists: (code: string) => call<{ exists: boolean }>('GET', `/games/${encodeURIComponent(code)}`),
};
