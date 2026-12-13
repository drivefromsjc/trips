import { Link } from 'react-router-dom';
import { SITE } from '../../config/site.js';
import { useOnlineStatus } from '../../hooks/dom.js';

/** Header + main + footer used by every page. Pages supply their own `nav` links and `footer` content. */
export function PageShell({ nav, footer, children }) {
  const online = useOnlineStatus();
  return (
    <>
      <a className="skip-link" href="#top">Skip to content</a>
      <header className="header">
        <Link to="/" className="brand" aria-label={`${SITE.name} — all trips`}>
          <span className="brand-icon" aria-hidden="true">{SITE.icon}</span> {SITE.name}
        </Link>
        <nav className="topnav" aria-label="Page">{nav}</nav>
      </header>
      {!online && <div className="offline-banner" role="status">You’re offline — showing trips saved on this device.</div>}
      <main id="top">{children}</main>
      <footer className="footer">{footer}</footer>
      <a href="#top" className="back-top" aria-label="Back to top">↑ Top</a>
    </>
  );
}
