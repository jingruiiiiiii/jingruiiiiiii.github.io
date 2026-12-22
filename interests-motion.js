const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scenes = [...document.querySelectorAll('.interest-art')].map(figure => {
  const canvas = figure.querySelector('canvas');
  return { figure, canvas, photo: figure.querySelector('img'), ctx: canvas.getContext('2d') };
});
const [sports, music] = scenes;
let frame;
let startedAt;

const forearm = [
  [675, 8], [804, 8], [823, 84], [802, 171], [713, 219],
  [674, 276], [651, 329], [637, 382], [627, 405],
  [600, 405], [596, 361], [599, 322], [610, 263], [651, 204], [668, 167]
];

function traceForearm(ctx) {
  ctx.beginPath();
  ctx.moveTo(...forearm[0]);
  for (const point of forearm.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}

function swing({ ctx, photo }, elapsed) {
  const impact = 378;
  const flightDuration = 680;
  const elbowX = 613;
  const elbowY = 398;
  const backswing = elapsed < 325 ? -.048 * Math.sin(Math.PI / 2 * elapsed / 325) : 0;
  const followThrough = elapsed >= 325 && elapsed < 780
    ? -.048 * Math.max(0, 1 - (elapsed - 325) / 53)
      + .128 * Math.sin(Math.PI * ((elapsed - 325) / 455) ** .58)
    : 0;
  const angle = backswing + followThrough;

  if (elapsed >= impact) {
    ctx.fillStyle = '#fdfdfd';
    ctx.fillRect(837, 14, 101, 84);
  }

  if (angle) {
    ctx.fillStyle = '#fdfdfd';
    traceForearm(ctx);
    ctx.fill();
    ctx.save();
    ctx.translate(elbowX, elbowY);
    ctx.rotate(angle);
    ctx.translate(-elbowX, -elbowY);
    traceForearm(ctx);
    ctx.clip();
    ctx.drawImage(photo, 0, 0);
    ctx.restore();
  }

  if (elapsed >= impact && elapsed < impact + flightDuration) {
    const progress = (elapsed - impact) / flightDuration;
    ctx.save();
    ctx.globalAlpha = (1 - progress) ** 1.4;
    ctx.translate(837 + progress * 505, 14 + progress * 38 + progress ** 2 * 145);
    ctx.rotate(-progress * .26);
    ctx.drawImage(photo, 837, 14, 101, 84, 0, 0, 101, 84);
    ctx.restore();
  }
}

function playPiano({ ctx, photo }, elapsed) {
  const time = elapsed % 5700;
  if (time > 3550) return;
  const envelope = Math.min(1, time / 360, (3550 - time) / 440);
  for (let x = 848; x < 939; x += 2) {
    const finger = Math.floor((x - 848) / 15);
    const edge = Math.sin(Math.PI * ((x - 848) % 15) / 15);
    const lift = Math.max(0, Math.sin(time / 100 + finger * 1.9)) ** 2 * edge * envelope * 13;
    ctx.drawImage(photo, x, 590, 2, 61, x, 590, 2, 61 - lift);
    ctx.drawImage(photo, x, 651, 2, 28, x, 651 - lift, 2, 28 + lift);
  }
}

const pianoEyes = [
  { left: [917, 355], right: [956, 383], top: [933, 348, 952, 352], bottom: [929, 385, 946, 393] },
  { left: [996, 360], right: [1068, 328], top: [1005, 316, 1048, 310], bottom: [1008, 382, 1053, 361] }
];

function movePianoHead({ ctx, photo }, elapsed) {
  const angle = Math.sin(elapsed * 2 * Math.PI / 6100) * .009;
  const nodPhase = ((elapsed + 5300) % 10400) / 1350;
  const nod = nodPhase < 1 ? Math.sin(nodPhase * Math.PI) ** 2 : 0;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(828, 57);
  ctx.lineTo(1298, 57);
  ctx.lineTo(1322, 449);
  ctx.lineTo(1198, 486);
  ctx.lineTo(1000, 479);
  ctx.lineTo(854, 414);
  ctx.closePath();
  ctx.clip();
  ctx.translate(1104, 464 + nod * 10);
  ctx.rotate(angle + nod * .033);
  ctx.scale(1, 1 - nod * .028);
  ctx.translate(-1104, -464);
  ctx.drawImage(photo, 0, 0);

  const blinkTime = (elapsed + 2450) % 4300;
  const progress = blinkTime / 480;
  if (progress < 1) {
    const closure = Math.min(1, progress / .45, (1 - progress) / .45);
    for (const { left, right, top, bottom } of pianoEyes) {
      const edge = top.map((coordinate, index) => coordinate + (bottom[index] - coordinate) * closure);
      const lid = ctx.createLinearGradient(0, Math.min(top[1], top[3]), 0, Math.max(bottom[1], bottom[3]));
      lid.addColorStop(0, '#e8b38c');
      lid.addColorStop(1, '#c88e6a');
      ctx.fillStyle = lid;
      ctx.beginPath();
      ctx.moveTo(...left);
      ctx.bezierCurveTo(...top, ...right);
      ctx.bezierCurveTo(edge[2], edge[3], edge[0], edge[1], ...left);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(...left);
      ctx.bezierCurveTo(...edge, ...right);
      ctx.strokeStyle = `rgba(64, 36, 24, ${closure * .8})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function animate(now) {
  startedAt ??= now;
  const elapsed = now - startedAt;
  scenes.forEach(({ figure, ctx, photo, canvas }) => {
    if (figure.classList.contains('animated')) {
      ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
    }
  });
  if (sports.figure.classList.contains('animated')) swing(sports, elapsed);
  if (music.figure.classList.contains('animated')) {
    movePianoHead(music, elapsed);
    playPiano(music, elapsed);
  }
  frame = requestAnimationFrame(animate);
}

function sync() {
  cancelAnimationFrame(frame);
  for (const { figure, ctx, photo, canvas } of scenes) {
    const ready = ctx && photo.complete && photo.naturalWidth && !document.hidden && !reduced.matches;
    if (ready) ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
    figure.classList.toggle('animated', Boolean(ready));
  }
  if (scenes.some(({ figure }) => figure.classList.contains('animated'))) {
    frame = requestAnimationFrame(animate);
  }
}
scenes.forEach(({ photo }) => photo.addEventListener('load', sync));
reduced.addEventListener('change', sync);
document.addEventListener('visibilitychange', sync);
window.addEventListener('pageshow', event => {
  if (event.persisted) startedAt = undefined;
});
sync();
