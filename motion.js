const hero = document.querySelector('.hero');
const portrait = document.querySelector('.portrait');
const canvas = portrait.querySelector('canvas');
const context = canvas.getContext('2d');
const source = document.createElement('canvas');
const width = source.width = canvas.width;
const height = source.height = canvas.height;
const sourceContext = source.getContext('2d', { willReadFrequently: true });
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const waveDuration = 2250;
const eyes = [
  { x: 684, y: 444, corners: [614, 455, 736, 450], top: [638, 394, 714, 393], bottom: [710, 475, 648, 490] },
  { x: 890, y: 416, corners: [838, 442, 959, 413], top: [852, 371, 923, 365], bottom: [928, 443, 874, 467] }
];
const mouth = { x: 698, y: 552, width: 222, height: 111 };
const target = { x: 0, y: 0 };
const gaze = { x: 0, y: 0 };
let active = false;
let inCenter = false;
let waveStart = -Infinity;
let renderedStill = false;

function startWave() {
  if (reduceMotion.matches) return;
  const now = performance.now();
  if (now - waveStart > waveDuration) waveStart = now;
}

window.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return;
  const vertical = event.clientY / innerHeight * 2 - 1;
  const follow = Math.min(1, Math.max(0, vertical / .14));
  target.x = (event.clientX / innerWidth * 2 - 1) * 19 * follow;
  target.y = Math.max(0, vertical) * 11;
  const bounds = hero.getBoundingClientRect();
  const centered = Math.abs(event.clientX - innerWidth / 2) < innerWidth * .11
    && Math.abs(event.clientY - (bounds.top + bounds.height / 2)) < bounds.height * .19;
  if (centered && !inCenter) startWave();
  inCenter = centered;
});
document.documentElement.addEventListener('pointerleave', () => {
  target.x = target.y = 0;
  inCenter = false;
});

function preparePhoto(photo) {
  sourceContext.drawImage(photo, 0, 0, width, height);
  const frame = sourceContext.getImageData(0, 0, width, height);
  const { data } = frame;
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  // Only remove near-white pixels connected to the border, preserving the whites of the eyes.
  function visit(index) {
    const pixel = index * 4;
    if (!data[pixel + 3] || Math.min(data[pixel], data[pixel + 1], data[pixel + 2]) < 233) return;
    data[pixel + 3] = 0;
    queue[tail++] = index;
  }
  for (let x = 0; x < width; x++) {
    visit(x);
    visit(x + width * (height - 1));
  }
  for (let y = 0; y < height; y++) {
    visit(y * width);
    visit(y * width + width - 1);
  }
  while (head < tail) {
    const index = queue[head++];
    const x = index % width;
    if (x > 0) visit(index - 1);
    if (x < width - 1) visit(index + 1);
    if (index >= width) visit(index - width);
    if (index < width * (height - 1)) visit(index + width);
  }
  sourceContext.putImageData(frame, 0, 0);
  mouth.original = sourceContext.getImageData(mouth.x, mouth.y, mouth.width, mouth.height);
  mouth.output = context.createImageData(mouth.width, mouth.height);
}

function drawEyes() {
  for (const eye of eyes) {
    const [leftX, leftY, rightX, rightY] = eye.corners;
    const x = eye.x + gaze.x;
    const y = eye.y + gaze.y;
    context.save();
    // The eyelids stay fixed while the round iris and its reflections move together.
    context.beginPath();
    context.moveTo(leftX, leftY);
    context.bezierCurveTo(...eye.top, rightX, rightY);
    context.bezierCurveTo(...eye.bottom, leftX, leftY);
    context.clip();

    const sclera = context.createLinearGradient(0, eye.y - 30, 0, eye.y + 32);
    sclera.addColorStop(0, '#8c7166');
    sclera.addColorStop(.38, '#eee7dc');
    sclera.addColorStop(.72, '#faf5e9');
    sclera.addColorStop(1, '#ddcbb9');
    context.fillStyle = sclera;
    context.fillRect(leftX - 4, eye.y - 55, rightX - leftX + 8, 115);

    const iris = context.createRadialGradient(x + 6, y + 8, 10, x, y, 34);
    iris.addColorStop(0, '#513b2c');
    iris.addColorStop(.61, '#49372a');
    iris.addColorStop(1, '#211914');
    paintCircle(x, y, 34, iris);
    paintCircle(x, y - 1, 22, '#181513');
    paintCircle(x - 12, y - 12, 6, '#fffdf6');
    paintCircle(x + 11, y + 10, 2.8, '#d7b59b80');
    context.restore();
  }
}

function paintCircle(x, y, radius, color) {
  context.beginPath();
  context.arc(x, y, radius, 0, 2 * Math.PI);
  context.fillStyle = color;
  context.fill();
}

function drawSmile(progress) {
  const lift = Math.sin(Math.PI * progress) * 13;
  const { original, output, width, height } = mouth;
  // Raise the existing lip corners with a local warp, keeping the lips closed.
  for (let column = 0; column < width; column++) {
    const left = Math.exp(-((column - 25) ** 2) / 430);
    const right = Math.exp(-((column - 195) ** 2) / 430);
    const edgeX = Math.min(1, column / 16, (width - 1 - column) / 16);
    const lipLine = 53 - column * .12;
    for (let row = 0; row < height; row++) {
      const edgeY = Math.min(1, row / 11, (height - 1 - row) / 11);
      const falloff = Math.exp(-((row - lipLine) ** 2) / 470);
      const sampleY = Math.min(height - 1, row + lift * (left + right) * falloff * edgeX * edgeY);
      const upperRow = Math.floor(sampleY);
      const lowerRow = Math.min(height - 1, upperRow + 1);
      const fraction = sampleY - upperRow;
      const pixel = (row * width + column) * 4;
      const upper = (upperRow * width + column) * 4;
      const lower = (lowerRow * width + column) * 4;
      for (let channel = 0; channel < 4; channel++) {
        output.data[pixel + channel] = original.data[upper + channel] * (1 - fraction)
          + original.data[lower + channel] * fraction;
      }
    }
  }
  context.putImageData(output, mouth.x, mouth.y);
}

function render(now) {
  const progress = (now - waveStart) / waveDuration;
  const waving = !reduceMotion.matches && progress >= 0 && progress < 1;
  gaze.x += ((reduceMotion.matches ? 0 : target.x) - gaze.x) * .17;
  gaze.y += ((reduceMotion.matches ? 0 : target.y) - gaze.y) * .17;
  const moving = !reduceMotion.matches && (Math.abs(gaze.x - target.x) + Math.abs(gaze.y - target.y) > .035);
  if (!active || waving || moving || !renderedStill) {
    context.clearRect(0, 0, width, height);
    if (waving) {
      // Keep the elbow anchored while bending successive rows toward the wrist.
      const swing = Math.sin(4 * Math.PI * progress) * Math.sin(Math.PI * progress) * 69;
      const split = 414;
      const anchor = 870;
      context.drawImage(source, split, 0, width - split, anchor, split, 0, width - split, anchor);
      context.drawImage(source, 0, anchor, width, height - anchor, 0, anchor, width, height - anchor);
      for (let row = 0; row < anchor; row += 2) {
        const bend = Math.min(1, (anchor - row) / 410);
        const shift = Math.round(swing * bend * bend);
        context.drawImage(source, 0, row, split, 2, shift, row, split, 2);
      }
    } else {
      context.drawImage(source, 0, 0);
    }
    if (waving) drawSmile(progress);
    if (!reduceMotion.matches) drawEyes();
    renderedStill = !waving && !moving;
    active = true;
  }
  requestAnimationFrame(render);
}

const photo = new Image();
photo.onload = () => {
  preparePhoto(photo);
  portrait.classList.add('ready');
  requestAnimationFrame(render);
};
reduceMotion.addEventListener('change', () => { renderedStill = false; });
photo.src = portraitSource;
