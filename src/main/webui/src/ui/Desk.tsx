import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { api, LOGOUT } from '../api';
import { Logo } from './bits';

/** Plain, quiet frame for the pages where people work rather than play. */
export function Desk({ bar, children }: { bar?: ReactNode; children: ReactNode }) {
  return (
    <div className="desk">
      <header className="deskbar">
        <Link className="wordmark" to="/"><Logo /></Link>
        {bar}
      </header>
      <main>{children}</main>
    </div>
  );
}

/** Navigation and account, for the pages that are not about one quiz. */
export function MainBar() {
  const [username, setUsername] = useState('');
  // Fails for visitors without a session, who can read the guide too
  useEffect(() => { api.me().then((me) => setUsername(me.username), () => {}); }, []);
  return (
    <>
      <nav className="mainnav" aria-label="Main">
        <NavLink to="/quizzes">Quizzes</NavLink>
        <NavLink to="/assistants">AI assistants</NavLink>
      </nav>
      {username && (
        <div className="account">
          <span title={username}>{username}</span>
          <a href={LOGOUT} onClick={() => localStorage.removeItem('blurtzy.signedIn')}>Log out</a>
        </div>
      )}
    </>
  );
}
