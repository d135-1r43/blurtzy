/* The Blurtzy blob watches you type, and politely shuts its eyes at the password. */
addEventListener('DOMContentLoaded', () => {
  const header = document.getElementById('kc-header');
  if (!header) return;
  const failed = document.querySelector('.pf-m-danger, .pf-m-error, [aria-invalid="true"]');
  header.insertAdjacentHTML('afterbegin', `
    <svg id="blob" viewBox="0 0 100 100" aria-hidden="true">
      <g class="bod">
        <path d="M50 7C57 27 87 39 87 64c0 20-17 30-37 30S13 84 13 64C13 39 43 27 50 7Z" fill="#ffe45c" stroke="#2a1140" stroke-width="5" stroke-linejoin="round"/>
        <g class="open">${[37, 63].map((x) => `<circle cx="${x}" cy="50" r="9" fill="#fff" stroke="#2a1140" stroke-width="3"/>
          <g class="pupil"><circle cx="${x}" cy="51" r="5" fill="#2a1140"/><circle cx="${x + 1.8}" cy="49.2" r="1.5" fill="#fff"/></g>`).join('')}</g>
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
    const reach = Math.min(1, far / 120) * 4;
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
