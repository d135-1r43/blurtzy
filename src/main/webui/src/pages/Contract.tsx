import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { annexes, CLAUSES, SOURCE, VERSION } from '../agreement';
import { api, ApiError, loginUrl, type Agreement } from '../api';
import { playMusic } from '../audio';
import { useLanguage } from '../i18n';
import { Desk, MainBar } from '../ui/Desk';
import { Linked } from '../ui/Linked';

const FIELDS = [['party', 200, 'organization'], ['address', 300, 'street-address'], ['name', 120, 'name'], ['position', 120, 'organization-title'], ['email', 255, 'email']] as const;

/** The data processing agreement: everyone can read it, and an account can conclude it for its school. */
export default function Contract() {
  const { t: { agreement: t }, when } = useLanguage();
  const [who, setWho] = useState<'loading' | 'visitor' | 'user' | 'unknown'>('loading');
  const [signed, setSigned] = useState<Agreement>();
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    playMusic(null);
    api.agreement().then((a) => { setSigned(a); setWho('user'); }, (e) => setWho(e instanceof ApiError && e.signedOut ? 'visitor' : 'unknown'));
  }, []);

  async function conclude(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (name: string) => String(form.get(name));
    setProblem('');
    setBusy(true);
    try {
      setSigned(await api.conclude({ version: VERSION, party: text('party'), address: text('address'), name: text('name'), position: text('position'), email: text('email'), authorised: form.has('authorised') }));
      scrollTo(0, 0);
    } catch (x) {
      if (x instanceof ApiError && x.signedOut) location.assign(loginUrl());
      else setProblem(x instanceof ApiError && x.conflict ? t.failed.conflict : t.failed.conclude);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Desk bar={<MainBar />}>
      <article className="page guide legal contract">
        <div className="screenonly">
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
          {signed && <p className="notice">{t.done(signed.party, when(signed.signedAt))}</p>}
          <p className="toolbar">
            <button type="button" className={signed ? 'primary' : ''} onClick={() => print()}>{t.print}</button>
            {!signed && <a href="#conclude">{t.toForm}</a>}
          </p>
        </div>

        <div lang="de" className="paper">
          <h2>Vertrag zur Auftragsverarbeitung für Blurtzy</h2>
          <p>Fassung {VERSION}. Zwischen dem Verantwortlichen und dem Auftragsverarbeiter aus Anhang I, für die Nutzung von blurtzy.com.</p>
          <p>Es gelten die folgenden Standardvertragsklauseln aus dem Durchführungsbeschluss (EU) 2021/915 der Kommission vom 4. Juni 2021, mit den Optionen für die Verordnung (EU) 2016/679 und einer allgemeinen Genehmigung für Unterauftragsverarbeiter. Die fakultative Klausel 5 ist nicht vereinbart. Amtlicher Text: <Linked text={SOURCE} /></p>
          {CLAUSES.map((c, i) => {
            if (c.kind === 'section') return <h3 key={i} className="part">{c.text}</h3>;
            if (c.kind === 'clause') return <h3 key={i}>{c.text}</h3>;
            if (c.kind === 'part') return <h4 key={i}>{c.text}</h4>;
            return <p key={i} className={c.label ? /\d/.test(c.label) ? 'item inner' : 'item' : undefined}>{c.label && <span>{c.label}</span>}{c.text}</p>;
          })}
          {annexes(signed).map((a) => (
            <section key={a.title}>
              <h3 className="part">{a.title}</h3>
              {a.parts.map((p) => (
                <div key={p.title}>
                  <h4>{p.title}</h4>
                  {p.text && <p><Linked text={p.text} /></p>}
                  {p.list && <ul>{p.list.map((x) => <li key={x}><Linked text={x} /></li>)}</ul>}
                </div>
              ))}
            </section>
          ))}
          <h3 className="part">Abschluss</h3>
          {signed
            ? <p>Elektronisch geschlossen am {new Date(signed.signedAt).toLocaleString('de-DE', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Berlin' })} Uhr (Art. 28 Abs. 9 DSGVO).{'\n'}Für den Verantwortlichen: {signed.name}, {signed.position}, {signed.party}{'\n'}Für den Auftragsverarbeiter: Markus Herhoffer{'\n'}Vertragsnummer: {signed.id}</p>
            : <p>Dieser Vertrag kommt elektronisch zustande, sobald der Verantwortliche ihn auf blurtzy.com mit seinen Angaben abschließt (Art. 28 Abs. 9 DSGVO). Dieses Exemplar ist noch nicht abgeschlossen.</p>}
        </div>

        {!signed && (
          <div id="conclude" className="screenonly">
            <h2>{t.conclude}</h2>
            {who === 'visitor' && <p>{t.needAccount[0]}<a href={loginUrl()}>{t.needAccount[1]}</a>{t.needAccount[2]}</p>}
            {who === 'unknown' && <p className="notice bad" role="alert">{t.failed.load}</p>}
            {who === 'user' && (
              <form className="agree" onSubmit={conclude}>
                <p>{t.who}</p>
                {FIELDS.map(([name, max, complete]) => (
                  <label key={name} className="field">{t.fields[name]}
                    {name === 'address'
                      ? <textarea name={name} rows={3} maxLength={max} required autoComplete={complete} />
                      : <input name={name} type={name === 'email' ? 'email' : 'text'} maxLength={max} required autoComplete={complete} />}
                  </label>
                ))}
                <label className="tick"><input type="checkbox" name="authorised" required />{t.authorised}</label>
                {problem && <p className="notice bad" role="alert">{problem}</p>}
                <p><button className="primary" disabled={busy}>{t.submit}</button></p>
              </form>
            )}
          </div>
        )}
        {signed && <p className="screenonly hint">{t.keepCopy} <Link to="/account">{t.toAccount}</Link></p>}
      </article>
    </Desk>
  );
}
