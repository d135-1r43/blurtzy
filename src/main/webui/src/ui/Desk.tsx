import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { api, LOGOUT } from '../api';
import { useLanguage } from '../i18n';
import { Logo } from './bits';
import { LanguageSelect } from './LanguageSelect';
import { LegalLinks } from './LegalLinks';

/** Plain, quiet frame for the pages where people work rather than play. */
export function Desk({ bar, children }: { bar?: ReactNode; children: ReactNode }) {
  return (
    <div className="desk">
      <header className="deskbar">
        <Link className="wordmark" to="/"><Logo /></Link>
        {bar}
      </header>
      <main>{children}</main>
      <LegalLinks />
    </div>
  );
}

/** Navigation and account, for the pages that are not about one quiz. */
export function MainBar() {
  const { t } = useLanguage();
  const [username, setUsername] = useState('');
  // Fails for visitors without a session, who can read the guide too
  useEffect(() => { api.me().then((me) => setUsername(me.username), () => {}); }, []);
  return (
    <>
      <nav className="mainnav" aria-label={t.nav.main}>
        <NavLink to="/quizzes">{t.nav.quizzes}</NavLink>
        <NavLink to="/results">{t.nav.results}</NavLink>
        <NavLink to="/assistants">{t.nav.assistants}</NavLink>
      </nav>
      <div className="account">
        <LanguageSelect />
        {username && (
          <>
            <Link className="who" to="/account" title={t.nav.account}>{username}</Link>
            <a href={LOGOUT} onClick={() => localStorage.removeItem('blurtzy.signedIn')}>{t.nav.logOut}</a>
          </>
        )}
      </div>
    </>
  );
}
