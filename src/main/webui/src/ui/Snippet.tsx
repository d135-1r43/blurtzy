import { useEffect, useState } from 'react';
import { useLanguage } from '../i18n';

/** Something to paste elsewhere, with a button that copies it. `prose` is for sentences rather than commands. */
export function Snippet({ text, label, prose = false }: { text: string; label: string; prose?: boolean }) {
  const { t: { assistants: t } } = useLanguage();
  const [note, setNote] = useState('');
  const copy = () => navigator.clipboard.writeText(text).then(() => setNote(t.copied), () => setNote(t.copyFailed));
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(''), 2500);
    return () => clearTimeout(timer);
  }, [note]);
  return (
    <div className={`snippet ${prose ? 'prose' : ''}`}>
      {prose ? <span className="ask">{text}</span> : <code>{text}</code>}
      <button type="button" aria-label={label} onClick={copy}>{t.copy}</button>
      <span className="hint" role="status">{note}</span>
    </div>
  );
}
