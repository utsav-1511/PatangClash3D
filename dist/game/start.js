// Prefer CDN ESM. The identical pinned module also ships with the Site for
// hosts whose content policy blocks imports or when the CDN is unavailable.
const error = document.querySelector('#error');
try {
  const three = await Promise.race([
    import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'),
    new Promise((_, reject) => setTimeout(reject, 3000))
  ]).catch(() => import('../vendor/three.module.min.js'));
  const {run} = await import('./main.js');
  run(three);
} catch (e) {
  console.error(e);
  error.textContent = 'Couldn’t start the arena. Reload the page to try again.';
  error.hidden = false;
}
