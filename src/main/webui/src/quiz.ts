import type { Question } from './api';

export const MAX_QUESTIONS = 50;
export const TIMES = [10, 20, 30, 45, 60, 90];

export const blankQuestion = (): Question => ({ text: '', answers: ['', '', '', ''], correct: [], seconds: 20, fact: null });

/** What still keeps a question from being played, or ''. Mirrors Question.complete() on the server. */
export function missing(q: Question): string {
  if (!q.text.trim()) return 'Needs a question';
  if (q.answers.filter((a) => a.trim()).length < 2) return 'Needs two answers';
  if (!q.correct.length) return 'Mark the right answer';
  if (q.correct.some((i) => !q.answers[i].trim())) return 'The right answer is empty';
  return '';
}
