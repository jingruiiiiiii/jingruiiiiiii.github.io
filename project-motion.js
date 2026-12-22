const scene = document.querySelector('.robot-scene');
const picture = scene.querySelector('img');
const stage = scene.querySelector('canvas');
const drawing = stage.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const cycle = 11000;
const typingEnd = 8200;
const dog = { x: 925, y: 423, width: 600, height: 485 };
const fingers = [[369, 397], [397, 426], [426, 454], [454, 479], [479, 500]];
let animation = 0;
let startedAt;

function tapFingers(elapsed) {
  for (const [index, [left, right]] of fingers.entries()) {
    const width = right - left;
    const pressure = Math.max(0, Math.sin(elapsed / 59 + index * 1.8)) ** 2;
    for (let x = left; x < right; x += 1) {
      const edge = Math.sin(Math.PI * (x - left) / width);
      const lift = pressure * edge * 6;
      drawing.drawImage(picture, x, 444, 1, 30, x, 444, 1, 30 - lift);
      drawing.drawImage(picture, x, 474, 1, 26, x, 474 - lift, 1, 26 + lift);
    }
  }
}

const midpoint = typingEnd / 2;
const distance = 102;

// Each window includes a margin around the calf and stops below the knee cap.
const legs = [
  { knee: [1094, 691], pair: 1, window: [[1075, 699], [1117, 699], [1167, 778], [1178, 835], [1114, 835], [1104, 765]] },
  { knee: [1365, 729], pair: 0, window: [[1350, 741], [1393, 741], [1453, 784], [1479, 853], [1418, 858], [1395, 799]] },
  { knee: [981, 690], pair: 0, window: [[961, 703], [1005, 703], [1046, 766], [1076, 853], [1008, 855], [1000, 782]] },
  { knee: [1183, 733], pair: 1, window: [[1159, 748], [1211, 748], [1252, 780], [1307, 886], [1235, 891], [1210, 824]] }
];

function drawCalf({ knee, pair, window }, phase, strength) {
  const [x, y] = knee;
  const angle = Math.sin(phase + pair * Math.PI) * strength * .052;
  drawing.save();
  drawing.beginPath();
  drawing.moveTo(...window[0]);
  for (const point of window.slice(1)) drawing.lineTo(...point);
  drawing.closePath();
  drawing.clip();
  drawing.translate(x, y);
  drawing.rotate(angle);
  drawing.drawImage(picture, -x, -y);
  drawing.restore();
}

function drawDog(elapsed) {
  const forward = elapsed < midpoint;
  const time = forward ? elapsed : typingEnd - elapsed;
  const progress = time / midpoint;
  const offset = distance * progress * progress * (3 - 2 * progress);
  const strength = Math.min(1, time / 500, Math.abs(midpoint - elapsed) / 450);
  const phase = time * 2 * Math.PI / 1650;

  drawing.fillStyle = '#fff';
  drawing.fillRect(dog.x, dog.y, dog.width, dog.height);
  drawing.save();
  drawing.translate(offset, 0);
  drawing.drawImage(picture, dog.x, dog.y, dog.width, dog.height,
    dog.x, dog.y, dog.width, dog.height);
  for (const leg of legs) drawCalf(leg, phase, strength);
  drawing.restore();
}

const blinkInterval = 3600;
const blinkDuration = 320;
// Coordinates follow each opening in the original 1672 × 941 photo.
const eyelids = [
  { left: [248, 191], right: [297, 192], upper: [259, 170, 289, 167], lower: [261, 201, 287, 210], tones: ['#d9a17f', '#bd8062'] },
  { left: [336, 185], right: [374, 175], upper: [344, 163, 369, 157], lower: [340, 199, 363, 201], tones: ['#d49a76', '#b77b5f'] }
];

function drawBlink(elapsed) {
  const sinceBlink = (elapsed + blinkInterval - 1600) % blinkInterval;
  if (sinceBlink >= blinkDuration) return;
  const progress = sinceBlink / blinkDuration;
  const travel = Math.min(1, progress / .41, (1 - progress) / .49);
  const closure = travel * travel * (3 - 2 * travel);

  for (const { left, right, upper, lower, tones } of eyelids) {
    drawing.save();
    drawing.beginPath();
    drawing.moveTo(...left);
    drawing.bezierCurveTo(...upper, ...right);
    drawing.bezierCurveTo(lower[2], lower[3], lower[0], lower[1], ...left);
    drawing.clip();

    const edge = upper.map((coordinate, index) => coordinate + (lower[index] - coordinate) * closure);
    const skin = drawing.createLinearGradient(0, Math.min(upper[1], upper[3]), 0, Math.max(lower[1], lower[3]));
    skin.addColorStop(0, tones[0]);
    skin.addColorStop(1, tones[1]);
    drawing.beginPath();
    drawing.moveTo(...left);
    drawing.bezierCurveTo(...upper, ...right);
    drawing.bezierCurveTo(edge[2], edge[3], edge[0], edge[1], ...left);
    drawing.fillStyle = skin;
    drawing.fill();

    drawing.beginPath();
    drawing.moveTo(...left);
    drawing.bezierCurveTo(...edge, ...right);
    drawing.strokeStyle = `rgba(65, 36, 28, ${closure * .85})`;
    drawing.lineWidth = 2;
    drawing.stroke();
    drawing.restore();
  }
}

function animate(now) {
  startedAt ??= now;
  const elapsed = (now - startedAt) % cycle;
  drawing.drawImage(picture, 0, 0);
  if (elapsed < typingEnd) {
    tapFingers(elapsed);
    drawDog(elapsed);
  }
  drawBlink(now - startedAt);
  animation = requestAnimationFrame(animate);
}

function syncAnimation() {
  cancelAnimationFrame(animation);
  const ready = drawing && picture.complete && picture.naturalWidth > 0 && !reduced.matches && !document.hidden;
  scene.classList.toggle('animated', Boolean(ready));
  if (ready) {
    startedAt = undefined;
    drawing.drawImage(picture, 0, 0);
    animation = requestAnimationFrame(animate);
  }
}

picture.addEventListener('load', syncAnimation);
reduced.addEventListener('change', syncAnimation);
document.addEventListener('visibilitychange', syncAnimation);
syncAnimation();
