const loadingRoot = document.documentElement;
const loadingStarted = performance.now();
const minimumLoadingTime = 1000;
loadingRoot.classList.add('decode-illustrations', 'page-loading');

document.addEventListener('DOMContentLoaded', async () => {
  const indicator = document.createElement('div');
  indicator.className = 'page-loader';
  indicator.setAttribute('role', 'status');
  indicator.setAttribute('aria-label', '页面加载中');
  const hint = document.createElement('span');
  hint.className = 'page-loader-hint';
  hint.textContent = '建议pc端浏览';
  indicator.append(hint);
  document.body.prepend(indicator);

  const illustrations = document.querySelectorAll('.portrait, .robot-scene, .interest-art');
  const decoded = Array.from(illustrations, async illustration => {
    const image = illustration.querySelector('img');
    if (!image) return;
    try {
      if (typeof image.decode === 'function') {
        await image.decode();
      } else if (!image.complete) {
        await new Promise(resolve => {
          image.addEventListener('load', resolve, { once: true });
          image.addEventListener('error', resolve, { once: true });
        });
      }
    } catch {
      // A failed illustration should leave the page and its navigation usable.
    }
    illustration.classList.add('illustration-decoded');
  });

  const delay = Math.max(0, minimumLoadingTime - (performance.now() - loadingStarted));
  await Promise.all([
    new Promise(resolve => setTimeout(resolve, delay)),
    Promise.race([
      Promise.allSettled(decoded),
      new Promise(resolve => setTimeout(resolve, 5000))
    ])
  ]);
  loadingRoot.classList.remove('page-loading');
  setTimeout(() => indicator.remove(), 240);
}, { once: true });
