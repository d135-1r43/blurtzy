import type { Question } from './api';

export const MAX_QUESTIONS = 50;
export const TIMES = [10, 20, 30, 45, 60, 90];

export const blankQuestion = (): Question => ({ text: '', answers: ['', '', '', ''], correct: [], seconds: 20, fact: null });

/** What still keeps a question from being played, or ''; `editor.missing` has the words. Mirrors Question.complete() on the server. */
export function missing(q: Question): 'text' | 'answers' | 'correct' | 'empty' | '' {
  if (!q.text.trim()) return 'text';
  if (q.answers.filter((a) => a.trim()).length < 2) return 'answers';
  if (!q.correct.length) return 'correct';
  if (q.correct.some((i) => !q.answers[i].trim())) return 'empty';
  return '';
}
