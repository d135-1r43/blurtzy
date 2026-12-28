import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { playMusic, sfx } from '../audio';
import { useLanguage } from '../i18n';
import { Creature } from '../ui/Creature';
import { Logo, Stage } from '../ui/bits';
import { LanguageSelect } from '../ui/LanguageSelect';
import { LegalLinks } from '../ui/LegalLinks';

/** Where players without a QR scanner type the room code. */
export default function Join() {
  const go = useNavigate();
  const { t } = useLanguage();
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState('');
  useEffect(() => playMusic(null), []);

  async function join(e: FormEvent) {
    e.preventDefault();
    const wanted = code.trim();
    try {
      if ((await api.exists(wanted)).exists) {
        sfx('join');
        go(`/play/${wanted}`);
      } else {
        setProblem(t.join.unknown(wanted));
      }
    } catch {
      setProblem(t.join.noAnswer);
    }
  }

  return (
    <Stage mood="lemon" className="center joinpage">
      <Link className="wordmark" to="/"><Logo /></Link>
      <Creature look={{ body: 4, color: 4, face: 5 }} open={code.length > 0} />
      <form className="join" onSubmit={join}>
        <label htmlFor="code">{t.join.code}</label>
        <input id="code" value={code} maxLength={5} autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false}
          placeholder="ZOBAL" onChange={(e) => { setCode(e.target.value.toUpperCase()); setProblem(''); }} />
        <button className="btn big" disabled={!code.trim()}>{t.join.submit}</button>
      </form>
      {problem && <p className="problem" role="alert">{problem}</p>}
      <LanguageSelect />
      <LegalLinks />
    </Stage>
  );
}
