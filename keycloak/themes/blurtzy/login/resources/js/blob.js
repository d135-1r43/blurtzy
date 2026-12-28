/* The legal pages belong to blurtzy.com, so other installations don't link to them; see legal.ts. */
addEventListener('DOMContentLoaded', () => {
  const box = document.querySelector('.pf-v5-c-login__container');
  if (!box || !['blurtzy.com', 'localhost', '127.0.0.1'].includes(location.hostname)) return;
  const german = document.documentElement.lang.startsWith('de');
  // In development the app has another port than Keycloak
  const app = location.port === '8180' ? 'http://localhost:8080' : '';
  box.insertAdjacentHTML('beforeend', `
    <nav class="legallinks" aria-label="${german ? 'Rechtliches' : 'Legal'}">
      <a href="${app}/impressum" target="_blank">${german ? 'Impressum' : 'Legal notice'}</a>
      <a href="${app}/datenschutz" target="_blank">${german ? 'Datenschutz' : 'Privacy'}</a>
    </nav>`);
});

/* The Blurtzy blob watches you type, and politely shuts its eyes at the password. */
addEventListener('DOMContentLoaded', () => {
  const header = document.getElementById('kc-header');
  if (!header) return;
  const name = document.getElementById('kc-header-wrapper');
  if (name) {
    const text = name.textContent.trim();
    name.classList.add('candy');
    name.setAttribute('role', 'img');
    name.setAttribute('aria-label', text);
    name.replaceChildren(...[...text].map((c, i) => {
      const letter = document.createElement('span');
      letter.textContent = c;
      letter.style.setProperty('--i', i);
      return letter;
    }));
  }
  const failed = document.querySelector('.pf-m-danger, .pf-m-error, [aria-invalid="true"]');
  header.insertAdjacentHTML('afterbegin', `
    <svg id="blob" viewBox="0 0 100 100" aria-hidden="true">
      <g class="bod">
        <clipPath id="inside"><path d="M44.5 12.5Q50 1 55.5 12.5C62 28 87 41 87 64c0 20-17 30-37 30S13 84 13 64C13 41 38 28 44.5 12.5Z"/></clipPath>
        <path d="M44.5 12.5Q50 1 55.5 12.5C62 28 87 41 87 64c0 20-17 30-37 30S13 84 13 64C13 41 38 28 44.5 12.5Z" fill="#ffe45c"/>
        <g clip-path="url(#inside)">
          <path d="M-5 55C8 92 72 98 105 40V105H-5Z" fill="#2a1140" opacity=".12"/>
          <ellipse rx="2.6" ry="6" fill="#fff" opacity=".75" transform="translate(43 28) rotate(32)"/>
        </g>
        <path d="M44.5 12.5Q50 1 55.5 12.5C62 28 87 41 87 64c0 20-17 30-37 30S13 84 13 64C13 41 38 28 44.5 12.5Z" fill="none" stroke="#2a1140" stroke-width="4.5" stroke-linejoin="round"/>
        <g class="open">${[37, 63].map((x) => `<circle cx="${x}" cy="50" r="9" fill="#fff"/>
          <g class="pupil"><circle cx="${x}" cy="50.5" r="4.7" fill="#2a1140"/><circle cx="${x + 1.6}" cy="48.7" r="1.6" fill="#fff"/></g>
          <circle cx="${x}" cy="50" r="9" fill="none" stroke="#2a1140" stroke-width="2.75"/>`).join('')}</g>
        <path class="shut" d="M28 50q9 8 18 0M54 50q9 8 18 0" fill="none" stroke="#2a1140" stroke-width="4" stroke-linecap="round"/>
        <path d="${failed ? 'M39 77q11-11 22 0' : 'M39 70q11 12 22 0'}" fill="none" stroke="#2a1140" stroke-width="4" stroke-linecap="round"/>
      </g>
    </svg>`);
  const blob = document.getElementById('blob');
  const look = (x, y) => {
    const box = blob.getBoundingClientRect();
    const dx = x - box.left - box.width / 2;
    const dy = y - box.top - box.height / 2;
    const far = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, far / 120) * 2.6;
    blob.style.setProperty('--x', `${(dx / far) * reach}px`);
    blob.style.setProperty('--y', `${(dy / far) * reach}px`);
  };
  const follow = (e) => {
    const field = e.target;
    if (!field.matches?.('input:not([type=checkbox])')) return;
    const secret = field.id.startsWith('password');
    blob.classList.toggle('shy', secret);
    if (secret) return;
    const box = field.getBoundingClientRect();
    look(box.left + Math.min(box.width, 20 + field.value.length * 9), box.top + 20);
  };
  addEventListener('pointermove', (e) => look(e.clientX, e.clientY));
  document.addEventListener('focusin', follow);
  document.addEventListener('input', follow);
  document.addEventListener('focusout', () => blob.classList.remove('shy'));
  if (document.activeElement) follow({ target: document.activeElement });
});
