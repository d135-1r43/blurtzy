import { useEffect, useRef, useState } from 'react';
import { api, ApiError, loginUrl, LOGOUT } from '../api';
import { playMusic } from '../audio';
import { useLanguage } from '../i18n';
import { Desk, MainBar } from '../ui/Desk';

export default function Account() {
  const { t: { account: t } } = useLanguage();
  const [username, setUsername] = useState('');
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  function failed(what: string, e: unknown) {
    if (e instanceof ApiError && e.signedOut) location.assign(loginUrl());
    else setProblem(what);
  }
  useEffect(() => {
    playMusic(null);
    api.me().then((me) => setUsername(me.username), (e) => failed(t.failed.load, e));
  }, []);

  async function remove() {
    setProblem('');
    setBusy(true);
    try {
      await api.removeAccount();
      Object.keys(localStorage).filter((k) => k === 'blurtzy.signedIn' || k.startsWith('blurtzy.host.')).forEach((k) => localStorage.removeItem(k));
      location.assign(LOGOUT);
    } catch (e) {
      setBusy(false);
      failed(t.failed.remove, e);
    }
  }

  return (
    <Desk bar={<MainBar />}>
      <article className="page guide">
        <h1>{t.title}</h1>
        {problem && <p className="notice bad" role="alert">{problem}</p>}
        {username && (
          <>
            <p>{t.signedInAs} <strong>{username}</strong></p>
            <h2>{t.remove}</h2>
            <p>{t.removeText}</p>
            <p><button type="button" className="danger" disabled={busy} onClick={() => { setTyped(''); dialog.current?.showModal(); }}>{t.remove}</button></p>
          </>
        )}
      </article>
      <dialog ref={dialog} aria-labelledby="doomed">
        <h2 id="doomed">{t.sure}</h2>
        <p>{t.sureText}</p>
        <label className="field confirmname">{t.typeName(username)}
          <input value={typed} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(e) => setTyped(e.target.value)} />
        </label>
        <form method="dialog">
          <button>{t.keep}</button>
          <button className="danger" disabled={typed.trim() !== username} onClick={remove}>{t.confirm}</button>
        </form>
      </dialog>
    </Desk>
  );
}
