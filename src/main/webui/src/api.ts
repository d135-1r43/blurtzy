import { language } from './i18n';

export interface Look { body: number; color: number; face: number }

export interface Player {
  id: string; name: string; look: Look; connected: boolean; answered: boolean;
  score: number; rank: number; previousRank: number; streak: number; gain: number; right: boolean;
  /** Host only, during the reveal. */
  choice?: number | null;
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

export interface QuizSummary { id: number; title: string; questionCount: number; ready: boolean; updatedAt: string }
export interface Question { text: string; answers: string[]; correct: number[]; seconds: number; fact: string | null }
export interface Draft { title: string; questions: Question[]; version?: number }
export interface Quiz extends Required<Draft> { id: number; updatedAt: string }

/** Keycloak shows its pages in the language chosen here. */
export const loginUrl = () => `/api/auth/login?ui_locales=${language()}`;
export const registerUrl = () => `${loginUrl()}&prompt=create`;
export const LOGOUT = '/api/auth/logout';

export class ApiError extends Error {
  constructor(readonly status: number) { super(`The server answered with ${status}`); }
  /** 499 is how Quarkus tells JavaScript that the session is gone. */
  get signedOut() { return this.status === 499 || this.status === 401; }
  get conflict() { return this.status === 409; }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'X-Requested-With': 'JavaScript', 'Accept-Language': language(), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new ApiError(res.status);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const api = {
  me: () => call<{ username: string }>('GET', '/me'),
  quizzes: () => call<QuizSummary[]>('GET', '/quizzes'),
  quiz: (id: string) => call<Quiz>('GET', `/quizzes/${id}`),
  create: (draft: Draft) => call<Quiz>('POST', '/quizzes', draft),
  save: (id: string, draft: Draft) => call<Quiz>('PUT', `/quizzes/${id}`, draft),
  copy: (id: number) => call<Quiz>('POST', `/quizzes/${id}/copy`),
  remove: (id: number) => call<void>('DELETE', `/quizzes/${id}`),
  open: (quizId: number) => call<{ code: string; hostKey: string; joinBase: string }>('POST', '/games', { quizId }),
  exists: (code: string) => call<{ exists: boolean }>('GET', `/games/${encodeURIComponent(code)}`),
};

/** Opens a room for a quiz and returns the address of its big screen. */
export async function openRoom(quizId: number) {
  const room = await api.open(quizId);
  localStorage.setItem(`blurtzy.host.${room.code}`, JSON.stringify(room));
  return `/host/${room.code}`;
}
