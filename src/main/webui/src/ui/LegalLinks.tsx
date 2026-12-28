import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n';
import { SHOW_LEGAL } from '../legal';

/** Links to the legal notice, privacy policy and data processing agreement, on every page outside of a running game. */
export function LegalLinks() {
  const { t } = useLanguage();
  if (!SHOW_LEGAL) return null;
  return (
    <nav className="legallinks" aria-label={t.legal.label}>
      <Link to="/impressum">{t.legal.imprint}</Link>
      <Link to="/datenschutz">{t.legal.privacy}</Link>
      <Link to="/avv">{t.legal.agreement}</Link>
    </nav>
  );
}
