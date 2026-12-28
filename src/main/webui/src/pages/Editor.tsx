import { useCallback, useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, loginUrl, openRoom, resultsOf, type Question } from '../api';
import { useLanguage } from '../i18n';
import { blankQuestion, MAX_QUESTIONS, missing, TIMES } from '../quiz';
import { Desk } from '../ui/Desk';
import { Noisemaker } from '../ui/Noisemaker';

/** `key` only exists in the browser, so a question stays selected while it moves around. */
type Item = Question & { key: number };
interface Work { title: string; items: Item[] }
type Status = 'saved' | 'saving' | 'offline' | 'signed-out' | 'conflict';

const MAC = /Mac|iPhone|iPad/.test(navigator.platform);
const keysFor = ({ ctrl, shift }: { ctrl: string; shift: string }) => ({
  create: MAC ? '⌘ ↵' : `${ctrl} Enter`,
  go: MAC ? '⌥ ↑ ↓' : 'Alt ↑ ↓',
  move: MAC ? '⌥ ⇧ ↑ ↓' : `Alt ${shift} ↑ ↓`,
  right: MAC ? '⌥ 1 – 4' : 'Alt 1 – 4',
});

let keys = 0;
const item = (q: Question): Item => ({ ...q, key: ++keys });
const padded = (answers: string[]) => [...answers, '', '', '', ''].slice(0, 4);

/** Saves shortly after the last change, one request at a time, and keeps trying while offline. */
function useAutosave(id: string) {
  const [status, setStatus] = useState<Status>('saved');
  const work = useRef<Work | null>(null);
  const version = useRef(0);
  const dirty = useRef(false);
  const stuck = useRef(false);
  const running = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flush = useCallback((): Promise<void> => {
    clearTimeout(timer.current);
    if (running.current) return running.current.then(() => (dirty.current && !stuck.current ? flush() : undefined));
    if (!dirty.current) return Promise.resolve();
    const { title, items } = work.current!;
    dirty.current = false;
    setStatus('saving');
    running.current = api.save(id, { title, version: version.current, questions: items.map(({ key: _, ...q }) => q) }).then(
      (saved) => {
        version.current = saved.version;
        stuck.current = false;
        setStatus(dirty.current ? 'saving' : 'saved');
      },
      (e) => {
        dirty.current = stuck.current = true;
        const known = e instanceof ApiError;
        setStatus(known && e.conflict ? 'conflict' : known && e.signedOut ? 'signed-out' : 'offline');
        if (!(known && e.conflict)) timer.current = setTimeout(flush, 5000);
      },
    ).finally(() => { running.current = null; });
    return running.current;
  }, [id]);

  const changed = useCallback((next: Work) => {
    work.current = next;
    dirty.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, stuck.current ? 5000 : 700);
  }, [flush]);

  const loaded = useCallback((v: number) => { version.current = v; }, []);
  const discard = useCallback(() => { clearTimeout(timer.current); dirty.current = false; }, []);
  const settled = useCallback(async () => { await flush(); return !dirty.current; }, [flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current || running.current) { void flush(); e.preventDefault(); } };
    addEventListener('beforeunload', warn);
    addEventListener('focus', flush);
    return () => {
      removeEventListener('beforeunload', warn);
      removeEventListener('focus', flush);
      if (dirty.current && !stuck.current) void flush();
      clearTimeout(timer.current);
    };
  }, [flush]);

  return { status, changed, loaded, settled, discard };
}

export default function Editor() {
  const id = useParams().id!;
  const go = useNavigate();
  const { t: { editor: t, instruments, questionOf, quizzes, nav } } = useLanguage();
  const KEYS = keysFor(t.keys);
  const [work, setWork] = useState<Work | null>(null);
  const [current, setCurrent] = useState(0);
  const [gone, setGone] = useState<'gone' | 'notLoaded' | null>(null);
  const [problem, setProblem] = useState('');
  const [removed, setRemoved] = useState<{ item: Item; at: number } | null>(null);
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
  const questionBox = useRef<HTMLTextAreaElement>(null);
  const answerBoxes = useRef<(HTMLInputElement | null)[]>([]);
  const { status, changed, loaded, settled, discard } = useAutosave(id);

  useEffect(() => {
    api.quiz(id).then(
      (q) => {
        const items = (q.questions.length ? q.questions : [blankQuestion()]).map((x) => item({ ...x, answers: padded(x.answers) }));
        loaded(q.version);
        setWork({ title: q.title, items });
        setCurrent(items[0].key);
      },
      (e) => {
        if (e instanceof ApiError && e.signedOut) location.assign(loginUrl());
        else setGone(e instanceof ApiError && e.status === 404 ? 'gone' : 'notLoaded');
      },
    );
  }, [id, loaded]);
  useEffect(() => {
    questionBox.current?.focus({ preventScroll: true });
    questionBox.current?.setSelectionRange(160, 160);
    document.querySelector('.editor nav [aria-current=true]')?.scrollIntoView({ block: 'nearest' });
  }, [current]);

  const shortcut = useRef<(e: globalThis.KeyboardEvent) => void>(undefined);
  useEffect(() => {
    const press = (e: globalThis.KeyboardEvent) => shortcut.current?.(e);
    addEventListener('keydown', press);
    return () => removeEventListener('keydown', press);
  }, []);

  if (!work) {
    return <Desk><div className="page">{gone && <><p className="notice bad" role="alert">{t[gone]}</p><button type="button" onClick={() => go('/quizzes')}>{t.back}</button></>}</div></Desk>;
  }

  const { items } = work;
  const at = Math.max(0, items.findIndex((x) => x.key === current));
  const q = items[at];
  const update = (next: Work) => { setWork(next); changed(next); setProblem(''); };
  const edit = (patch: Partial<Question>) => update({ ...work, items: items.map((x, i) => (i === at ? { ...x, ...patch } : x)) });
  const full = items.length >= MAX_QUESTIONS;

  function insert(fresh: Item, where: number) {
    update({ ...work!, items: [...items.slice(0, where), fresh, ...items.slice(where)] });
    setCurrent(fresh.key);
  }
  /** Starts the next question right below this one. An untouched question is reused, so nobody piles up blanks. */
  function createNext() {
    const untouched = !q.text.trim() && q.answers.every((a) => !a.trim());
    if (untouched) questionBox.current?.focus();
    else if (!full) insert(item({ ...blankQuestion(), seconds: q.seconds }), at + 1);
  }
  function remove() {
    const rest = items.filter((_, i) => i !== at);
    const left = rest.length ? rest : [item(blankQuestion())];
    update({ ...work!, items: left });
    setRemoved({ item: q, at });
    setCurrent(left[Math.min(at, left.length - 1)].key);
  }
  function move(from: number, to: number) {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    update({ ...work!, items: next });
  }
  function toggle(n: number) {
    edit({ correct: q.correct.includes(n) ? q.correct.filter((c) => c !== n) : [...q.correct, n].sort() });
  }
  /** Enter walks through the fields and, after the last answer, on to a new question. */
  function advance(e: KeyboardEvent, n: number) {
    if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (n < 3) answerBoxes.current[n + 1]?.focus();
    else if (at < items.length - 1) setCurrent(items[at + 1].key);
    else createNext();
  }
  /** A pasted list fills one answer per line. */
  function paste(e: ClipboardEvent, n: number) {
    const lines = e.clipboardData.getData('text').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return;
    e.preventDefault();
    edit({ answers: q.answers.map((a, i) => lines[i - n]?.slice(0, 80) ?? a) });
  }
  shortcut.current = (e) => {
    const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    // By position, because Option turns digits into other characters on a Mac. Ctrl + Alt is AltGr.
    const digit = /^(?:Digit|Numpad)([1-4])$/.exec(e.code)?.[1];
    if (e.isComposing) return;
    if (e.key === 'Enter' && (MAC ? e.metaKey : e.ctrlKey)) {
      e.preventDefault();
      if (!e.repeat) createNext();
    } else if (e.altKey && !e.ctrlKey && !e.metaKey && step && !(e.target instanceof HTMLSelectElement)) {
      e.preventDefault();
      if (e.shiftKey) move(at, at + step);
      else if (items[at + step]) setCurrent(items[at + step].key);
    } else if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && digit) {
      e.preventDefault();
      if (!e.repeat) toggle(Number(digit) - 1);
    }
  };
  async function host() {
    const bad = items.findIndex(missing);
    if (bad >= 0) {
      setCurrent(items[bad].key);
      return setProblem(t.unfinished(bad + 1, t.missing[missing(items[bad]) || 'text']));
    }
    if (!(await settled())) return setProblem(t.unsavedHost);
    try {
      go(await openRoom(Number(id)));
    } catch {
      setProblem(t.notOpened);
    }
  }
  async function leave(to: string) {
    if (await settled()) go(to);
    else setProblem(t.unsavedLeave);
  }

  return (
    <Desk bar={
      <>
        <button type="button" onClick={() => leave('/quizzes')}>{t.all}</button>
        <input className="titlebox" aria-label={t.title} placeholder={quizzes.untitled} maxLength={80} value={work.title} onChange={(e) => update({ ...work, title: e.target.value })} />
        <span className={`status ${status}`} role="status">
          {t.status[status]}
        </span>
        <button type="button" onClick={() => leave(resultsOf(id))}>{nav.results}</button>
        <button type="button" className="primary" onClick={host}>{t.host}</button>
      </>
    }>
      {status === 'signed-out' && <p className="notice bad" role="alert">{t.signedOut[0]}<a href={loginUrl()} target="_blank" rel="noreferrer">{t.signedOut[1]}</a>{t.signedOut[2]}</p>}
      {status === 'conflict' && <p className="notice bad" role="alert">{t.conflict[0]}<button type="button" onClick={() => { discard(); location.reload(); }}>{t.conflict[1]}</button>{t.conflict[2]}</p>}
      {problem && <p className="notice bad" role="alert">{problem}</p>}
      <div className="editor">
        <nav aria-label={t.questions}>
          <ol>
            {items.map((x, i) => {
              const lacks = missing(x);
              return <li key={x.key} draggable className={drag && drag.over === i && drag.from !== i ? (drag.from < i ? 'drop-below' : 'drop-above') : ''}
                onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; setDrag({ from: i, over: i }); }}
                onDragOver={(e) => { if (!drag) return; e.preventDefault(); if (drag.over !== i) setDrag({ ...drag, over: i }); }}
                onDrop={(e) => { e.preventDefault(); if (drag) move(drag.from, i); setDrag(null); }} onDragEnd={() => setDrag(null)}>
                <button type="button" aria-current={i === at} onClick={() => setCurrent(x.key)}>
                  <span className="number">{i + 1}</span>
                  <span className="what"><span>{x.text || t.newQuestion}</span>{lacks && <small>{t.missing[lacks]}</small>}</span>
                </button>
              </li>;
            })}
          </ol>
          <button type="button" className="add" disabled={full} onClick={() => insert(item(blankQuestion()), items.length)}><span className="number" aria-hidden="true">+</span>{t.add}</button>
          {full && <p className="hint">{t.full(MAX_QUESTIONS)}</p>}
        </nav>

        <section aria-label={t.nth(at + 1)} key={q.key}>
          <div className="toolbar">
            <h1>{questionOf(at + 1, items.length)}</h1>
            <button type="button" disabled={at === 0} onClick={() => move(at, at - 1)}>{t.up}</button>
            <button type="button" disabled={at === items.length - 1} onClick={() => move(at, at + 1)}>{t.down}</button>
            <button type="button" disabled={full} onClick={() => insert(item({ ...q, answers: [...q.answers], correct: [...q.correct] }), at + 1)}>{t.duplicate}</button>
            <button type="button" onClick={remove}>{t.remove}</button>
          </div>
          {removed && (
            <p className="notice" role="status">{t.removed(removed.at + 1)}{' '}
              <button type="button" onClick={() => { insert(removed.item, Math.min(removed.at, items.length)); setRemoved(null); }}>{t.undo}</button>
              <button type="button" onClick={() => setRemoved(null)}>{t.dismiss}</button>
            </p>
          )}

          <label className="field">{t.question}
            <textarea ref={questionBox} rows={2} maxLength={160} value={q.text} onChange={(e) => edit({ text: e.target.value.replace(/\n/g, ' ') })}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.nativeEvent.isComposing) { e.preventDefault(); answerBoxes.current[0]?.focus(); } }} />
            <span className="count">{t.count(q.text.length, 160)}</span>
          </label>

          <fieldset>
            <legend>{t.answers}</legend>
            <p className="hint">{t.answersHint}</p>
            {q.answers.map((a, n) => (
              <div className={`answerrow ${q.correct.includes(n) ? 'right' : ''}`} key={n}>
                <Noisemaker index={n} />
                <input ref={(el) => { answerBoxes.current[n] = el; }} value={a} maxLength={80} aria-label={`${t.answer(n + 1)}, ${instruments[n]}`} placeholder={n < 2 ? t.answer(n + 1) : t.optional(n + 1)}
                  onChange={(e) => edit({ answers: q.answers.map((old, k) => (k === n ? e.target.value : old)) })} onKeyDown={(e) => advance(e, n)} onPaste={(e) => paste(e, n)} />
                <label><input type="checkbox" checked={q.correct.includes(n)} onChange={() => toggle(n)} />{t.right}</label>
              </div>
            ))}
            {q.answers.every((a) => !a) && <button type="button" onClick={() => edit({ answers: [...t.trueFalse, '', ''], correct: [] })}>{t.fillTrueFalse}</button>}
          </fieldset>

          <div className="pair">
            <label className="field">{t.time}
              <select value={q.seconds} onChange={(e) => edit({ seconds: Number(e.target.value) })}>
                {[...new Set([...TIMES, q.seconds])].sort((a, b) => a - b).map((s) => <option key={s} value={s}>{t.seconds(s)}</option>)}
              </select>
            </label>
            <label className="field">{t.fact}
              <input value={q.fact ?? ''} maxLength={200} onChange={(e) => edit({ fact: e.target.value || null })} />
            </label>
          </div>

          <div className="nextup">
            <button type="button" className="primary" disabled={full} aria-keyshortcuts={MAC ? 'Meta+Enter' : 'Control+Enter'} onClick={createNext}>{t.next} <kbd>{KEYS.create}</kbd></button>
            <dl aria-label={t.shortcuts}>
              <div><dt><kbd>{KEYS.go}</kbd></dt><dd>{t.switchQuestion}</dd></div>
              <div><dt><kbd>{KEYS.move}</kbd></dt><dd>{t.moveQuestion}</dd></div>
              <div><dt><kbd>{KEYS.right}</kbd></dt><dd>{t.markRight}</dd></div>
            </dl>
          </div>
        </section>
      </div>
    </Desk>
  );
}
