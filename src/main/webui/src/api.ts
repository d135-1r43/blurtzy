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
  /** Host only, on the podium: where to find the results. */
  resultId?: string;
  /** Local clock time at which the phase ends; added on arrival so device clocks don't matter. */
  endsAt: number;
}
export interface RoomError { t: 'error'; reason: string; text: string }

export interface QuizSummary { id: number; title: string; questionCount: number; ready: boolean; updatedAt: string }
export interface Question { text: string; answers: string[]; correct: number[]; seconds: number; fact: string | null }
export interface Draft { title: string; questions: Question[]; version?: number }
export interface Quiz extends Required<Draft> { id: number; updatedAt: string }

export interface ResultSummary {
  id: string; quizId: number; title: string; startedAt: string; total: number; asked: number; playerCount: number; rightPercent: number;
}
export interface GivenAnswer { choice: number | null; power: number; ms: number; right: boolean; gain: number }
export interface QuestionStats {
  number: number; text: string; answers: string[]; correct: number[]; counts: number[];
  right: number; rightRaised: number; wrong: number; wrongRaised: number; unanswered: number;
  rightPercent: number; /** Null if nobody answered. */ certainty: number | null; averageSeconds: number | null;
}
export type InsightKind = 'RETEACH' | 'MISCONCEPTION' | 'OVERCONFIDENT' | 'SHAKY' | 'SOLID' | 'SUPPORT' | 'QUIET';
export interface Insight { kind: InsightKind; questions: number[]; people: string[]; answer: string | null; count: number | null }
/** Mirrors Report.java, which explains the figures. */
export interface Report {
  id: string; quizId: number; title: string; startedAt: string; asked: number; total: number; rightPercent: number;
  /** An answer is null if the person had not joined yet. */
  ranking: { rank: number; name: string; score: number; right: number; wrong: number; unanswered: number; rightPercent: number; answers: (GivenAnswer | null)[] }[];
  questions: QuestionStats[]; insights: Insight[];
}

/** Keycloak shows its pages in the language chosen here. */
export const loginUrl = () => `/api/auth/login?ui_locales=${language()}`;
export const registerUrl = () => `${loginUrl()}&prompt=create`;
export const LOGOUT = '/api/auth/logout';

/** A concluded data processing agreement, see agreement.ts. */
export interface Agreement { id: string; version: string; party: string; address: string; name: string; position: string; email: string; signedAt: string }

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
  removeAccount: () => call<void>('DELETE', '/me'),
  agreement: () => call<Agreement | undefined>('GET', '/agreement'),
  conclude: (signature: Omit<Agreement, 'id' | 'signedAt'> & { authorised: boolean }) => call<Agreement>('POST', '/agreement', signature),
  quizzes: () => call<QuizSummary[]>('GET', '/quizzes'),
  quiz: (id: string) => call<Quiz>('GET', `/quizzes/${id}`),
  create: (draft: Draft) => call<Quiz>('POST', '/quizzes', draft),
  save: (id: string, draft: Draft) => call<Quiz>('PUT', `/quizzes/${id}`, draft),
  copy: (id: number) => call<Quiz>('POST', `/quizzes/${id}/copy`),
  remove: (id: number) => call<void>('DELETE', `/quizzes/${id}`),
  results: () => call<ResultSummary[]>('GET', '/results'),
  result: (id: string) => call<Report>('GET', `/results/${encodeURIComponent(id)}`),
  removeResult: (id: string) => call<void>('DELETE', `/results/${id}`),
  open: (quizId: number) => call<{ code: string; hostKey: string; joinBase: string }>('POST', '/games', { quizId }),
  exists: (code: string) => call<{ exists: boolean }>('GET', `/games/${encodeURIComponent(code)}`),
};

/** The page with the games of one quiz. */
export const resultsOf = (quizId: number | string) => `/results?quiz=${quizId}`;

/** Opens a room for a quiz and returns the address of its big screen. */
export async function openRoom(quizId: number) {
  const room = await api.open(quizId);
  localStorage.setItem(`blurtzy.host.${room.code}`, JSON.stringify(room));
  return `/host/${room.code}`;
}
