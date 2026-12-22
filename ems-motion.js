const scene = document.querySelector('.ems-scene');
const photo = scene.querySelector('img');
const canvas = scene.querySelector('canvas');
const context = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let animation;
let startedAt;

const handle = [[1218, 567], [1277, 570], [1312, 584], [1321, 616], [1278, 635], [1216, 635]];
// Keep the upper tripod foot outside both the source and destination masks.
const cameraHead = [[1252, 526], [1274, 515], [1301, 498], [1320, 485], [1374, 485], [1409, 511], [1412, 568], [1380, 591], [1346, 596], [1313, 596], [1262, 579]];

function clipRegion(outline) {
  context.beginPath();
  context.moveTo(...outline[0]);
  for (const point of outline.slice(1)) context.lineTo(...point);
  context.closePath();
  context.clip();
}

function rotateRegion(outline, pivotX, pivotY, angle, isolateSource = false) {
  context.save();
  clipRegion(outline);
  context.translate(pivotX, pivotY);
  context.rotate(angle);
  context.translate(-pivotX, -pivotY);
  if (isolateSource) clipRegion(outline);
  context.drawImage(photo, 0, 0);
  context.restore();
}

function render(now) {
  startedAt ??= now;
  const elapsed = (now - startedAt) % 6200;
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);
  if (elapsed < 3700) {
    const progress = elapsed / 3700;
    const tilt = Math.sin(progress * 4 * Math.PI) * Math.sin(progress * Math.PI);
    rotateRegion(handle, 1335, 602, tilt * .043);
    rotateRegion(cameraHead, 1341, 594, tilt * .18, true);
  }
  animation = requestAnimationFrame(render);
}

function sync() {
  cancelAnimationFrame(animation);
  const play = context && photo.complete && photo.naturalWidth && !reducedMotion.matches && !document.hidden;
  scene.classList.toggle('animated', Boolean(play));
  if (play) {
    startedAt = undefined;
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    animation = requestAnimationFrame(render);
  }
}

photo.addEventListener('load', sync);
reducedMotion.addEventListener('change', sync);
document.addEventListener('visibilitychange', sync);
sync();
