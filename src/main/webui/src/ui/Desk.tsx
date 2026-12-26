import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LOGOUT } from '../api';

/** Plain, quiet frame for the pages where people work rather than play. */
export function Desk({ bar, children }: { bar?: ReactNode; children: ReactNode }) {
  return (
    <div className="desk">
      <header className="deskbar">
        <Link className="wordmark" to="/">Blurtzy</Link>
        {bar}
      </header>
      <main>{children}</main>
    </div>
  );
}

export function LogOut() {
  return <a href={LOGOUT} onClick={() => localStorage.removeItem('blurtzy.signedIn')}>Log out</a>;
}
