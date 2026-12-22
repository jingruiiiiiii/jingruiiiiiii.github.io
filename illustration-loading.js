document.documentElement.classList.add('decode-illustrations');

document.addEventListener('DOMContentLoaded', () => {
  for (const illustration of document.querySelectorAll('.portrait, .robot-scene, .interest-art')) {
    const image = illustration.querySelector('img');
    if (!image) continue;

    const reveal = () => illustration.classList.add('illustration-decoded');
    if (typeof image.decode === 'function') {
      image.decode().then(reveal, reveal);
    } else if (image.complete) {
      reveal();
    } else {
      image.addEventListener('load', reveal, { once: true });
      image.addEventListener('error', reveal, { once: true });
    }
  }
});
