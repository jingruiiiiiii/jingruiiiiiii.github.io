const droneScene = document.querySelector('.drone-scene');
const rotorCanvas = droneScene.querySelector('canvas');
const rotorContext = rotorCanvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const rotorGroups = [
  [[790, 59], [933, 58], [777, 96], [951, 97]],
  [[336, 153], [333, 222], [529, 226], [481, 284]],
  [[658, 271], [829, 237], [852, 277], [647, 345]],
  [[1153, 193], [1158, 276], [1318, 288], [1304, 354]],
  [[215, 489], [232, 590], [403, 602], [402, 686]],
  [[487, 426], [470, 554], [706, 472], [710, 605]],
  [[886, 444], [1050, 430], [837, 517], [1021, 513]],
  [[1435, 463], [1494, 493], [1233, 532], [1284, 573]],
  [[1123, 619], [1116, 705], [876, 721], [935, 790]]
];
let frame;

function paintRotors(now) {
  rotorContext.clearRect(0, 0, rotorCanvas.width, rotorCanvas.height);
  rotorGroups.forEach((group, index) => {
    const radius = [31, 39, 36, 39, 43, 47, 37, 44, 46][index];
    group.forEach(([x, y], rotor) => {
      rotorContext.save();
      rotorContext.translate(x, y);
      rotorContext.rotate((rotor % 2 ? .26 : -.27));
      rotorContext.scale(1, .30);
      const haze = rotorContext.createRadialGradient(0, 0, 3, 0, 0, radius);
      haze.addColorStop(0, '#5353530a');
      haze.addColorStop(.53, '#53535323');
      haze.addColorStop(1, '#53535300');
      rotorContext.fillStyle = haze;
      rotorContext.fillRect(-radius, -radius, radius * 2, radius * 2);
      const phase = now * .047 * (rotor % 2 ? -1 : 1) + index;
      for (let trail = 0; trail < 4; trail++) {
        rotorContext.save();
        rotorContext.rotate(phase - trail * .31);
        rotorContext.fillStyle = `rgba(67, 67, 67, ${.095 - trail * .019})`;
        rotorContext.beginPath();
        rotorContext.ellipse(0, 0, radius * .87, 4.6, 0, 0, 2 * Math.PI);
        rotorContext.fill();
        rotorContext.restore();
      }
      rotorContext.restore();
    });
  });
  frame = requestAnimationFrame(paintRotors);
}

function syncRotors() {
  cancelAnimationFrame(frame);
  const play = rotorContext && !document.hidden && !reduced.matches;
  rotorCanvas.style.visibility = play ? 'visible' : '';
  if (play) frame = requestAnimationFrame(paintRotors);
}

reduced.addEventListener('change', syncRotors);
document.addEventListener('visibilitychange', syncRotors);
syncRotors();
