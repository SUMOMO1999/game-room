/*
MIT License

Copyright (c) 2026 Ranzhouhua

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
import {toCheckpoint,restoreCheckpoint} from './checkpoint.mjs'
const Art = (() => {
  const palette = {
    amber: '#e5b777', mint: '#a0d9b8', ink: '#e7eee5',
    fire: '#ed9366', ice: '#9edbd8', lightning: '#efcf7b', poison: '#b0c78c'
  };
  const rarity = { common: '#a5b4a1', rare: '#8fc7c7', epic: '#c7a7d8', legendary: '#e5b777' };
  const iconPaths = {
    outpost: '<path d="m12 2 9 5v10l-9 5-9-5V7Z"/><path d="M8 16V9l4-3 4 3v7M6 17h12M12 6V2M10 12h4M12 10v5"/>',
    play: '<path d="m8 5 11 7-11 7Z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5M12 17h.01"/>',
    restart: '<path d="M4 10a8 8 0 1 1 1 8M4 4v6h6"/>',
    shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/><path d="M12 7v10M8 12h8"/>',
    bullet: '<path d="M9 19V8l3-5 3 5v11ZM8 19h8M9 10h6M9 16h6"/>',
    speed: '<path d="M4 17a9 9 0 1 1 16 0M12 12l5-5M6 17h12M12 3v2M4 9l2 1M20 9l-2 1"/><circle cx="12" cy="12" r="1.5"/>',
    crosshair: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/>',
    range: '<path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5M7 7l10 10M7 7v4M7 7h4M17 17h-4M17 17v-4"/>',
    heal: '<path d="m12 3 7 4v10l-7 4-7-4V7Z"/><path d="M12 8v8M8 12h8"/>',
    heart: '<path d="M12 20 4 12C-1 5 8 0 12 7c4-7 13-2 8 5Z"/><path d="M5 11h4l2-3 3 7 2-4h4"/>',
    skull: '<path d="M6 15a8 8 0 1 1 12 0v5H6ZM9 20v-3M15 20v-3"/><circle cx="8.5" cy="10" r="1.5"/><circle cx="15.5" cy="10" r="1.5"/><path d="m11 14 1-2 1 2"/>',
    lightning: '<path d="m13 2-9 12h7l-1 8 10-13h-7Z"/>',
    fire: '<path d="M12 2c2 5 7 7 7 12a7 7 0 0 1-14 0c0-3 2-5 4-7l1 4c2-3 2-6 2-9Z"/><path d="M12 12c-4 4-3 8 0 8s4-4 0-8Z"/>',
    ice: '<path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M17 19l-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1"/>',
    poison: '<path d="M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13Z"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/><path d="m10 18 2-1 2 1"/>',
    split: '<path d="M12 21V12M12 12 4 4M12 12l8-8M4 4v5M4 4h5M20 4h-5M20 4v5"/><circle cx="12" cy="12" r="2"/>',
    multi: '<path d="M6 19V9l2-3 2 3v10M14 19V9l2-3 2 3v10M4 19h16M6 12h4M14 12h4M12 2v3"/>',
    scatter: '<path d="M12 21 3 4M12 21V3M12 21 21 4M2 8l1-4 4 1M9 6l3-3 3 3M17 5l4-1 1 4"/>',
    vortex: '<path d="M12 3a9 9 0 1 1-9 9 6 6 0 1 0 6-6 3 3 0 1 0 3 3"/>',
    atom: '<ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1"/>',
    fortress: '<path d="M4 21V5h4v4h3V5h2v4h3V5h4v16ZM10 21v-6h4v6M4 12h16"/>',
    chaos: '<path d="m12 2 10 6v8l-10 6-10-6V8ZM12 2v20M2 8l10 6 10-6M2 16l10-6 10 6"/>',
    infinity: '<path d="M12 12c-3-7-10-6-10 0s7 7 10 0 10-6 10 0-7 7-10 0Z"/>',
    bounce: '<path d="m3 19 6-8 5 4 7-11M16 4h5v5"/><circle cx="9" cy="11" r="2"/>'
  };
  const cardIcons = {
    C01: 'bullet', C02: 'shield', C03: 'speed', C04: 'range', C05: 'heal',
    C06: 'bullet', C07: 'vortex', C08: 'crosshair', C09: 'skull', C10: 'heart',
    C11: 'lightning', C12: 'heart', C13: 'fire', C14: 'fortress', C15: 'skull',
    C16: 'heal', C17: 'multi', C18: 'scatter', C19: 'vortex', C20: 'split',
    C21: 'bounce', C22: 'atom', C23: 'fire', C24: 'ice', C25: 'lightning',
    C26: 'poison', C27: 'chaos', C28: 'infinity'
  };
  let terrain = null;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function icon(name) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.outpost}</svg>`;
  }

  function seededRandom(seed) {
    let value = seed;
    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function polygon(context, points, fill, stroke, width = 1) {
    context.beginPath();
    context.moveTo(points[0][0], points[0][1]);
    for (const point of points.slice(1)) context.lineTo(point[0], point[1]);
    context.closePath();
    if (fill) { context.fillStyle = fill; context.fill(); }
    if (stroke) { context.strokeStyle = stroke; context.lineWidth = width; context.stroke(); }
  }

  function line(context, points, color, width = 1) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(points[0][0], points[0][1]);
    for (const point of points.slice(1)) context.lineTo(point[0], point[1]);
    context.stroke();
  }

  function circle(context, x, y, radius, fill, stroke, width = 1) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    if (fill) { context.fillStyle = fill; context.fill(); }
    if (stroke) { context.strokeStyle = stroke; context.lineWidth = width; context.stroke(); }
  }

  function ellipse(context, x, y, radiusX, radiusY, fill) {
    context.fillStyle = fill;
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
    context.fill();
  }

  function hex(context, x, y, radius, fill, stroke, angle = Math.PI / 6) {
    const points = Array.from({ length: 6 }, (_, index) => {
      const direction = angle + index * Math.PI / 3;
      return [x + Math.cos(direction) * radius, y + Math.sin(direction) * radius];
    });
    polygon(context, points, fill, stroke);
  }

  function box(context, x, y, width, height, radius, fill, stroke) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    if (fill) { context.fillStyle = fill; context.fill(); }
    if (stroke) { context.strokeStyle = stroke; context.lineWidth = 1; context.stroke(); }
  }

  function rock(context, x, y, size, rotation, shade) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    ellipse(context, 3, 7, size * 1.1, size * .66, '#15251d55');
    polygon(context, [[-size, 0], [-size * .6, -size * .5], [size * .32, -size * .7], [size, -.1 * size], [.8 * size, .5 * size], [-.2 * size, .7 * size]], shade, '#1d302555');
    polygon(context, [[-size, 0], [-size * .6, -size * .5], [size * .32, -size * .7], [-.15 * size, -.05 * size]], '#bdc19a11');
    line(context, [[-size * .3, size * .3], [0, 0], [size * .5, -size * .2]], '#182c2333');
    context.restore();
  }

  function crate(context, x, y, width, height, rotation) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    box(context, 2, 5, width, height, 2, '#0d1f1c66');
    box(context, 0, 0, width, height, 2, '#465347', '#7d866655');
    box(context, 3, 3, width - 6, height - 6, 1, '#354738', '#1a3029');
    for (let offset = 8; offset < width - 4; offset += 8) {
      line(context, [[offset, 5], [offset, height - 5]], '#7c866444', 2);
    }
    context.fillStyle = '#baaf7866';
    context.fillRect(4, 5, 3, height - 10);
    context.fillRect(width - 7, 5, 3, height - 10);
    line(context, [[0, 0], [width, 0]], '#a8ae8555');
    context.restore();
  }

  function barrier(context, x, y, count) {
    for (let index = 0; index < count; index++) {
      const offset = x + index * 23;
      box(context, offset + 3, y + 6, 21, 12, 2, '#13282166');
      polygon(context, [[offset, y], [offset + 20, y], [offset + 22, y + 7], [offset + 19, y + 14], [offset - 2, y + 14]], '#66705a', '#2b4134');
      line(context, [[offset + 2, y + 2], [offset + 17, y + 2]], '#a6ad8277');
      line(context, [[offset + 5, y + 4], [offset + 8, y + 10]], '#c0ab7066', 2);
      line(context, [[offset + 12, y + 4], [offset + 15, y + 10]], '#c0ab7066', 2);
    }
  }

  function createTerrain() {
    const buffer = document.createElement('canvas');
    buffer.width = 960; buffer.height = 1440;
    const context = buffer.getContext('2d');
    context.scale(2, 2);
    const random = seededRandom(208607);
    const ground = context.createLinearGradient(0, 0, 0, 720);
    ground.addColorStop(0, '#34463a');
    ground.addColorStop(.45, '#485744');
    ground.addColorStop(1, '#283f35');
    context.fillStyle = ground; context.fillRect(0, 0, 480, 720);
    for (let index = 0; index < 22; index++) {
      const positionX = random() * 480, positionY = random() * 720;
      const stain = context.createRadialGradient(positionX, positionY, 0, positionX, positionY, 40 + random() * 75);
      stain.addColorStop(0, index % 2 ? '#b2aa7620' : '#0c252a36');
      stain.addColorStop(1, '#00000000');
      context.fillStyle = stain; context.fillRect(0, 0, 480, 720);
    }
    for (let row = 0; row < 29; row++) {
      for (let column = 0; column < 12; column++) {
        const positionX = column * 42 + (row % 2 ? 21 : 0);
        const positionY = row * 24 + 12;
        const roadWidth = 82 + positionY * .14;
        if (Math.abs(positionX - 240) < roadWidth && random() > .18) {
          hex(context, positionX, positionY, 23, random() > .5 ? '#b8b48807' : '#152c230a', '#b8bc9414');
        }
      }
    }
    for (let index = 0; index < 2900; index++) {
      context.fillStyle = random() > .5 ? '#bdc39d12' : '#0a25191a';
      const size = random() * 1.4 + .3;
      context.fillRect(random() * 480, random() * 720, size * 2, size);
    }
    for (let side = 0; side < 2; side++) {
      context.save();
      if (side) { context.translate(480, 0); context.scale(-1, 1); }
      polygon(context, [[0, 0], [42, 0], [61, 83], [35, 135], [55, 207], [40, 264], [62, 332], [35, 414], [55, 494], [32, 578], [61, 660], [39, 720], [0, 720]], '#1f362d66');
      for (let index = 0; index < 32; index++) {
        rock(context, random() * 47, index * 24 + random() * 16, 9 + random() * 20, random() * 6, index % 2 ? '#384b39' : '#46513c');
      }
      for (let index = 0; index < 75; index++) {
        const positionX = 10 + random() * 55, positionY = random() * 720;
        const length = random() * 9 + 3;
        line(context, [[positionX - 3, positionY + 2], [positionX, positionY - length], [positionX + 2, positionY + 1]], '#9da27535', .8);
      }
      context.restore();
    }
    for (let index = 0; index < 36; index++) {
      const positionX = random() < .5 ? 55 + random() * 64 : 367 + random() * 66;
      rock(context, positionX, random() * 560 + 130, 2 + random() * 6, random() * 6, '#566047');
    }
    line(context, [[50, 612], [68, 612], [68, 651], [136, 651], [136, 665], [214, 665]], '#0c271e99', 5);
    line(context, [[50, 610], [70, 610], [70, 649], [138, 649], [138, 663], [214, 663]], '#84947577', 2);
    line(context, [[266, 665], [326, 665], [340, 676], [405, 676], [418, 657], [480, 657]], '#93a17c66', 2);
    crate(context, 45, 145, 32, 48, -.12);
    crate(context, 402, 310, 35, 53, .15);
    crate(context, 28, 644, 32, 37, -.12);
    crate(context, 431, 570, 26, 44, .13);
    barrier(context, 74, 602, 5);
    barrier(context, 294, 602, 5);
    context.save();
    context.translate(240, 649);
    hex(context, 0, 4, 53, '#122d2244', '#8ca27944');
    hex(context, 0, 4, 47, '#80917311', '#80977355');
    for (let index = 0; index < 8; index++) {
      context.save(); context.rotate(index * Math.PI / 4);
      context.fillStyle = '#c9bd8466'; context.fillRect(-1, -58, 2, 9);
      context.restore();
    }
    context.restore();
    context.font = 'bold 27px "Consolas", monospace';
    context.textAlign = 'center'; context.fillStyle = '#bcc49722';
    context.fillText('07', 240, 581);
    context.font = '8px "Consolas", monospace'; context.fillStyle = '#c6c69944';
    context.fillText('KEEP CLEAR', 240, 598);
    line(context, [[113, 512], [113, 532], [130, 532]], '#c6c69933', 2);
    line(context, [[367, 512], [367, 532], [350, 532]], '#c6c69933', 2);
    const vignette = context.createRadialGradient(240, 380, 100, 240, 380, 450);
    vignette.addColorStop(0, '#071d1700'); vignette.addColorStop(1, '#071d1780');
    context.fillStyle = vignette; context.fillRect(0, 0, 480, 720);
    return buffer;
  }

  function drawEnvironment(context, time, title) {
    if (!terrain) terrain = createTerrain();
    context.drawImage(terrain, 0, 0, 480, 720);
    const motionTime = reducedMotion.matches ? 0 : time;
    context.save();
    context.globalCompositeOperation = 'screen';
    for (let index = 0; index < 24; index++) {
      const positionX = (index * 73.7 + Math.sin(index * 2.3 + motionTime * .13) * 23 + 480) % 480;
      const positionY = (index * 137 + motionTime * (1.2 + index % 3) + 30) % 720;
      const alpha = .1 + (Math.sin(motionTime * .5 + index) + 1) * .14;
      circle(context, positionX, positionY, index % 4 === 0 ? 1.3 : .65, `rgba(220,213,153,${alpha})`);
    }
    if (!title) {
      const defenseGlow = context.createRadialGradient(240, 650, 12, 240, 650, 100);
      defenseGlow.addColorStop(0, '#91b98718'); defenseGlow.addColorStop(1, '#91b98700');
      context.fillStyle = defenseGlow; context.fillRect(130, 540, 220, 180);
    }
    context.restore();
  }

  function drawTower(context, tower, time, hero = false) {
    const element = tower.elementType;
    const accent = tower.hurtFlash > 0 ? '#f19b83' : palette[element] || palette.amber;
    context.save();
    context.translate(tower.x, tower.y);
    if (!hero) {
      context.save();
      circle(context, 0, 0, tower.attackRange, '#c4d1a103');
      context.setLineDash([4, 9]);
      circle(context, 0, 0, tower.attackRange, null, '#b9caa53b');
      context.setLineDash([]);
      context.strokeStyle = '#bbd5ac55'; context.lineWidth = 1.5;
      const scan = reducedMotion.matches ? -Math.PI / 2 : time * .2;
      context.beginPath(); context.arc(0, 0, tower.attackRange, scan, scan + .14); context.stroke();
      context.restore();
    } else {
      context.scale(2.05, 2.05);
      context.save();
      context.rotate(-Math.PI / 6);
      hex(context, 0, 7, 56, '#9ea88a13', '#bac09a55');
      hex(context, 0, 7, 50, '#112c2555', '#81977266');
      context.restore();
    }
    ellipse(context, 4, 18, 38, 23, '#081b1699');
    hex(context, 0, 7, 34, '#273d35', '#738573');
    hex(context, 0, 4, 30, '#526456', '#9aad91');
    circle(context, 0, 3, 23, '#283f36', '#7b8f75', 1.3);
    circle(context, 0, 3, 19, '#102c25', '#9bab7b66');
    for (let index = 0; index < 4; index++) {
      context.save(); context.rotate(Math.PI / 4 + index * Math.PI / 2);
      box(context, -6, -34, 12, 20, 2, '#233c32', '#7f9276');
      box(context, -4, -32, 8, 7, 1, '#9aa589');
      line(context, [[-3, -22], [3, -22]], accent, 2);
      circle(context, 0, -28, 1, '#31483b');
      context.restore();
    }
    context.save();
    context.rotate(tower.currentAngle);
    const recoil = tower.muzzleFlash * 2.5;
    context.translate(-recoil, 0);
    box(context, 4, -5, 30, 13, 2, '#112b22');
    box(context, 3, -7, 30, 12, 2, '#758c78', '#b9c6a6');
    box(context, 13, -6, 19, 9, 1, '#354f42');
    line(context, [[16, -4], [29, -4]], '#a1b697', 1.5);
    box(context, 28, -9, 10, 16, 2, '#344f40', '#9cae8d');
    box(context, 31, -7, 5, 12, 1, accent);
    line(context, [[36, -4], [36, 2]], '#233f31', 2);
    polygon(context, [[-18, -12], [-8, -19], [9, -16], [16, -7], [16, 7], [4, 16], [-13, 13], [-20, 3]], '#19382c', '#b1bda0');
    polygon(context, [[-18, -12], [-8, -19], [9, -16], [13, -10], [-8, -8], [-17, 0]], '#a4b19a');
    polygon(context, [[-17, 0], [-8, -8], [13, -10], [16, -7], [16, 7], [4, 16], [-13, 13]], '#5d7d62');
    polygon(context, [[-13, 1], [-5, -5], [8, -6], [11, -1], [8, 8], [-7, 9]], '#345641', '#8ca68b');
    box(context, -8, -4, 12, 9, 2, '#1d3b2b', '#859e77');
    line(context, [[-5, -1], [1, -1]], accent, 2);
    line(context, [[-5, 3], [1, 3]], accent, 1);
    for (let offset = -9; offset <= 5; offset += 4) line(context, [[offset, 11], [offset + 1, 14]], '#172f24', 1.5);
    circle(context, -12, -6, 1.6, '#d4d5b3');
    circle(context, 9, 5, 1.5, '#d4d5b3');
    if (tower.multiShot > 0) {
      box(context, 7, 9, 24, 5, 1, '#758c78', '#b9c6a6');
      box(context, 25, 8, 8, 7, 1, accent);
    }
    if (tower.muzzleFlash > 0) {
      context.save(); context.globalAlpha = tower.muzzleFlash;
      context.globalCompositeOperation = 'screen';
      const muzzleGlow = context.createRadialGradient(42, -1, 1, 42, -1, 17);
      muzzleGlow.addColorStop(0, '#fff7d6'); muzzleGlow.addColorStop(.3, accent); muzzleGlow.addColorStop(1, '#e5b77700');
      circle(context, 42, -1, 17, muzzleGlow);
      polygon(context, [[36, -1], [43, -5], [40, -10], [47, -5], [55, -1], [47, 2], [43, 9], [42, 3]], '#fff2c8');
      context.restore();
    }
    context.restore();
    if (element) {
      context.save(); context.globalCompositeOperation = 'screen';
      circle(context, 0, 3, 33, null, accent, .8);
      context.restore();
    }
    context.restore();
  }

  function drawEnemy(context, enemy, target = { x: 240, y: 650 }) {
    const size = enemy.size;
    const boss = enemy.type === 'BOSS';
    const fast = enemy.type === 'FAST';
    const tank = enemy.type === 'TANK';
    const shell = enemy.hitFlash > .2 ? '#eee6cf' : tank ? '#89917b' : boss ? '#a75e52' : fast ? '#c6a363' : '#b77964';
    const highlight = tank ? '#c1c4a0' : fast ? '#e5c883' : boss ? '#e29474' : '#dbaa87';
    const angle = Math.atan2(target.x - enemy.x, target.y - enemy.y);
    const stride = reducedMotion.matches ? 0 : Math.sin(enemy.wobble * (fast ? 2.6 : 1.5));
    context.save();
    context.translate(enemy.x, enemy.y);
    ellipse(context, 2, size * .5, size * 1.3, size * .75, '#132b1f77');
    context.save(); context.rotate(-angle);
    context.lineCap = 'round'; context.lineJoin = 'round';
    for (let side = -1; side <= 1; side += 2) {
      for (let index = 0; index < 3; index++) {
        const offset = (index - 1) * size * .65;
        const swing = stride * (index % 2 ? -1 : 1) * size * .25;
        const points = [[side * size * .55, offset], [side * size * 1.15, offset + swing], [side * size * 1.4, offset + size * .4 + swing]];
        line(context, points, '#25372a', tank ? 4 : boss ? 4.5 : 2.8);
        line(context, points, tank ? '#a0a487' : '#8a6b53', tank ? 1.5 : 1);
      }
    }
    if (tank) {
      polygon(context, [[0, -size], [size * .83, -size * .45], [size, size * .4], [size * .5, size * .9], [-size * .5, size * .9], [-size, size * .4], [-size * .83, -size * .45]], '#394a36', '#bdbe9b');
      polygon(context, [[0, -size * .92], [size * .65, -size * .45], [size * .8, size * .35], [0, size * .8], [-size * .8, size * .35], [-size * .65, -size * .45]], shell);
      line(context, [[0, -size * .9], [0, size * .6]], '#4b5c3f', 2);
      line(context, [[-size * .65, -size * .2], [0, size * .05], [size * .65, -size * .2]], highlight, 2);
      line(context, [[-size * .7, size * .23], [0, size * .45], [size * .7, size * .23]], '#aeb395', 2);
    } else if (fast) {
      polygon(context, [[0, -size * 1.35], [size * .65, -size * .2], [size * .9, size * .6], [0, size], [-size * .9, size * .6], [-size * .65, -size * .2]], '#5c5736', '#c6b476');
      polygon(context, [[0, -size * 1.2], [size * .48, -.1 * size], [0, size * .7], [-size * .48, -.1 * size]], shell);
      line(context, [[0, -size * .8], [0, size * .4]], highlight, 1.5);
    } else {
      ellipse(context, 0, -size * .15, size * .8, size, '#4c4231');
      ellipse(context, 0, -size * .22, size * .7, size * .83, shell);
      ellipse(context, -size * .2, -size * .37, size * .4, size * .57, highlight);
      line(context, [[0, -size * .9], [0, size * .35]], '#744f3d', 1);
      if (boss) {
        for (let side = -1; side <= 1; side += 2) {
          polygon(context, [[side * size * .45, -size * .6], [side * size * 1.1, -size * 1.2], [side * size * .9, size * .2], [side * size * .35, size * .5]], shell, highlight);
        }
        polygon(context, [[0, -size * 1.2], [size * .23, -size * .7], [0, -.2 * size], [-size * .23, -size * .7]], '#e1b685', '#523b2d');
      }
    }
    ellipse(context, 0, size * .65, size * .55, size * .35, '#323c2b');
    for (let side = -1; side <= 1; side += 2) {
      line(context, [[side * size * .4, size * .65], [side * size * .6, size * 1.05], [side * size * .15, size * 1.15]], '#cdc4a2', boss ? 2.6 : 1.3);
      circle(context, side * size * .28, size * .58, boss ? 2.2 : 1.2, boss ? '#ffca88' : '#e7d69c');
    }
    context.restore();
    const statuses = [
      ['burn', palette.fire], ['slow', palette.ice], ['poison', palette.poison], ['stun', palette.lightning]
    ].filter(([name]) => enemy.debuffs.some(debuff => debuff.type === name));
    if (statuses.length) {
      const statusColor = statuses[0][1];
      context.save(); context.globalAlpha = .6;
      circle(context, 0, 0, size * 1.5, null, statusColor, 1);
      context.restore();
      statuses.forEach(([, color], index) => hex(context, -size + index * 7, -size - 13, 2.5, color));
    }
    if (enemy.hp < enemy.maxHP || boss) {
      const width = size * 2.7;
      box(context, -width / 2 - 1, -size - 8, width + 2, 5, 1, '#11251e');
      context.fillStyle = boss ? '#ea9b7b' : '#ced19e';
      context.fillRect(-width / 2, -size - 7, width * Math.max(0, enemy.hp / enemy.maxHP), 3);
    }
    if (boss) {
      context.font = '7px "Consolas", monospace'; context.textAlign = 'center'; context.fillStyle = '#f4c79b';
      context.fillText('OVERLORD', 0, -size - 13);
    }
    context.restore();
  }

  function drawProjectile(context, projectile) {
    const color = projectile.color;
    const trail = projectile.trail;
    context.save();
    context.lineCap = 'round';
    for (let index = 1; index < trail.length; index++) {
      context.globalAlpha = index / trail.length * .65;
      line(context, [[trail[index - 1].x, trail[index - 1].y], [trail[index].x, trail[index].y]], color, projectile.size * (index / trail.length) * .85);
    }
    context.globalAlpha = 1;
    context.translate(projectile.x, projectile.y);
    context.rotate(Math.atan2(projectile.vy, projectile.vx));
    context.shadowColor = color; context.shadowBlur = projectile.isCrit ? 10 : 4;
    if (projectile.element === 'ice') {
      polygon(context, [[-projectile.size, 0], [0, -projectile.size * .65], [projectile.size * 1.5, 0], [0, projectile.size * .65]], color);
    } else {
      box(context, -projectile.size, -projectile.size * .36, projectile.size * 2.2, projectile.size * .72, 1, color);
    }
    context.shadowBlur = 0;
    circle(context, projectile.size * .4, 0, projectile.size * .35, '#fff3d4');
    context.restore();
  }

  function drawParticle(context, particle) {
    const alpha = Math.max(0, particle.life / particle.maxLife);
    const size = particle.size * (.35 + .65 * alpha);
    context.save(); context.globalAlpha = alpha;
    if (particle.type === 'ring') {
      circle(context, particle.x, particle.y, particle.size * (1.5 - alpha), null, particle.color, Math.max(.5, alpha * 2));
    } else if (particle.type === 'rect') {
      context.translate(particle.x, particle.y); context.rotate(alpha * 3);
      context.fillStyle = particle.color; context.fillRect(-size / 2, -size / 2, size, size * .6);
    } else {
      line(context, [[particle.x, particle.y], [particle.x - particle.vx * .016, particle.y - particle.vy * .016]], particle.color, Math.max(1, size * .5));
      circle(context, particle.x, particle.y, size * .35, particle.color);
    }
    context.restore();
  }

  function render(gameState, context) {
    const time = reducedMotion.matches ? 0 : performance.now() / 1000;
    const title = gameState.state === 0;
    const shake = reducedMotion.matches ? 0 : Math.min(3, gameState.screenShake);
    context.save();
    context.fillStyle = '#263d31'; context.fillRect(0, 0, 480, 720);
    if (shake > 0 && gameState.state === 1 && !gameState.paused && !gameState.helpOpen) {
      context.translate(Math.sin(time * 111) * shake, Math.cos(time * 97) * shake);
    }
    drawEnvironment(context, time, title);
    if (title) {
      context.save();
      const spotlight = context.createRadialGradient(240, 431, 15, 240, 431, 175);
      spotlight.addColorStop(0, '#a5bf8b22'); spotlight.addColorStop(1, '#a5bf8b00');
      context.fillStyle = spotlight; context.fillRect(0, 200, 480, 380);
      const preview = { ...gameState.tower, x: 240, y: 432, currentAngle: -1.35 + Math.sin(time * .25) * .1 };
      drawTower(context, preview, time, true);
      drawEnemy(context, { type: 'NORMAL', x: 98, y: 395, size: 12, hp: 20, maxHP: 20, hitFlash: 0, wobble: time, debuffs: [] });
      drawEnemy(context, { type: 'FAST', x: 373, y: 467, size: 11, hp: 12, maxHP: 12, hitFlash: 0, wobble: time + 3, debuffs: [] });
      context.restore();
    } else {
      for (const lightning of gameState.lightningEffects) lightning.render(context);
      for (const enemy of gameState.enemies) if (enemy.active) enemy.render(context);
      gameState.tower.render(context);
      for (const projectile of gameState.projectiles) projectile.render(context);
      for (const particle of gameState.particles) particle.render(context);
      for (const text of gameState.dmgTexts) text.render(context);
      if (gameState.tower.currentHP < gameState.tower.maxHP * .25) {
        const danger = context.createRadialGradient(240, 400, 180, 240, 400, 410);
        danger.addColorStop(0, '#b15a4200');
        danger.addColorStop(1, `rgba(153,61,40,${.18 + Math.sin(time * 2) * .05})`);
        context.fillStyle = danger; context.fillRect(0, 0, 480, 720);
      }
    }
    context.restore();
    if (typeof GameUI !== 'undefined') GameUI.update(gameState);
  }

  return { render, icon, cardIcons, rarity, palette, reducedMotion, drawTower, drawEnemy, drawProjectile, drawParticle };
})();

// 常量 & 配置
const W = 480, H = 720;
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const pixelRatio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
canvas.width = W * pixelRatio; canvas.height = H * pixelRatio;
ctx.scale(pixelRatio, pixelRatio);

const TOWER_Y = H - 70;
const SPAWN_MARGIN = 40;
const CONTACT_RADIUS = 25;
const HIT_RADIUS = 18;
const MAX_PARTICLES = 400;
const MAX_DAMAGE_TEXTS = 60;
const MAX_PROJECTILES = 150; // 稍微增加以应对多重射击

const STATES = { TITLE: 0, PLAYING: 1, CARD_SELECT: 2, GAME_OVER: 3 };

// 工具函数
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function rand(a, b) { return a + Math.random() * (b - a); }
function randInt(a, b) { return Math.floor(rand(a, b + 1)); }
function randPick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function normalize(x, y) {
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
}

// 粒子系统
class Particle {
  constructor(x, y, vx, vy, life, size, color, type = 'circle', gravity = true) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.life = this.maxLife = life;
    this.size = size; this.color = color; this.type = type;
    this.gravity = gravity;
    this.active = true;
  }
  update(dt) {
    this.life -= dt;
    if (this.life <= 0) { this.active = false; return; }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.gravity) this.vy += 60 * dt;
  }
  render(ctx) {
    Art.drawParticle(ctx, this);
  }
}

// 飘字系统（增强版，带重力和缩放）
class DamageText {
  constructor(x, y, text, color, big = false, isCrit = false) {
    this.x = x; this.y = y; this.text = text; this.color = color;
    this.life = this.maxLife = big ? 1.2 : 0.9;
    this.vy = big ? -120 : -80;
    this.vx = rand(-40, 40);
    this.gravity = 200;
    this.size = big ? 19 : 12;
    this.big = big;
    this.isCrit = isCrit;
    this.scale = isCrit ? 1.8 : 1;
    this.active = true;
    this.rotation = rand(-0.2, 0.2);
  }
  update(dt) {
    this.life -= dt;
    if (this.life <= 0) { this.active = false; return; }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += this.gravity * dt;
    this.vx *= 0.98;

    if (this.isCrit) {
      const t = 1 - this.life / this.maxLife;
      this.scale = 1 + Math.sin(t * Math.PI) * 0.8;
      this.rotation = Math.sin(t * Math.PI * 2) * 0.1;
    }
  }
  render(ctx) {
    const alpha = clamp(this.life / this.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.scale(this.scale, this.scale);
    ctx.fillStyle = this.color;
    ctx.font = `bold ${this.size}px "Consolas", "Microsoft YaHei"`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.strokeStyle = '#182b22';
    ctx.lineWidth = this.isCrit ? 3 : 2.5;
    ctx.lineJoin = 'round';
    ctx.strokeText(this.text, 0, 0);
    ctx.fillText(this.text, 0, 0);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

// 闪电特效类
class LightningEffect {
  constructor(points, color) {
    this.points = points;
    this.life = 0.25;
    this.maxLife = 0.25;
    this.color = color;
    this.active = true;
  }
  update(dt) {
    this.life -= dt;
    if (this.life <= 0) this.active = false;
  }
  render(ctx) {
    const alpha = this.life / this.maxLife;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 3;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(this.points[0].x, this.points[0].y);
    for (let i = 1; i < this.points.length; i++) {
      ctx.lineTo(this.points[i].x, this.points[i].y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.points[0].x, this.points[0].y);
    for (let i = 1; i < this.points.length; i++) {
      ctx.lineTo(this.points[i].x, this.points[i].y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// 子弹（修复版）
class Projectile {
  constructor(x, y, target, damage, isCrit, tower, options = {}) {
    this.x = x; this.y = y;
    this.target = target;
    this.damage = damage;
    this.isCrit = isCrit;
    this.tower = tower;
    this.speed = 550;
    this.active = true;
    this.trail = [];

    this.element = tower.elementType;
    this.isSplit = options.isSplit || false;
    this.splitGeneration = options.splitGeneration || 0;
    this.pierceLeft = options.pierce !== undefined ? options.pierce : tower.pierceCount;
    this.hitEnemies = new Set();

    this.size = 3 * tower.bulletSize * (this.isSplit ? 0.7 : 1);
    this.color = this.getElementColor();
    this.trailLength = tower.trailLength;

    this.angle = options.angle !== undefined ? options.angle : Math.atan2(target.y - y, target.x - x);
    this.vx = Math.cos(this.angle) * this.speed;
    this.vy = Math.sin(this.angle) * this.speed;

    this.homing = this.pierceLeft <= 0 && !options.noHoming;
  }

  getElementColor() {
    if (this.isSplit) return '#b8c4ac';
    return Art.palette[this.element] || (this.isCrit ? '#f4cf82' : '#dedcb3');
  }

  update(dt) {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > this.trailLength) this.trail.shift();

    if (this.homing && this.target && this.target.active) {
      const d = normalize(this.target.x - this.x, this.target.y - this.y);
      this.vx = lerp(this.vx, d.x * this.speed, dt * 5);
      this.vy = lerp(this.vy, d.y * this.speed, dt * 5);
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.x < -100 || this.x > W + 100 || this.y < -100 || this.y > H + 100) {
      this.active = false;
      return;
    }

    // 改进的碰撞检测：寻找最近的有效敌人
    let hitTarget = null;
    let minHitDist = Infinity;

    // 优先检查原始目标（如果还在且有效）
    if (this.target && this.target.active && this.target.hp > 0 &&
        dist(this, this.target) < HIT_RADIUS + this.target.size) {
      hitTarget = this.target;
    } else {
      // 寻找范围内最近的有效敌人
      for (const e of game.enemies) {
        if (e.active && e.hp > 0) {
          const d = dist(this, e);
          const hitDist = HIT_RADIUS + e.size;
          if (d < hitDist && d < minHitDist) {
            // 穿透子弹检查是否已击中过
            if (this.pierceLeft <= 0 || !this.hitEnemies.has(e)) {
              minHitDist = d;
              hitTarget = e;
            }
          }
        }
      }
    }

    if (hitTarget) {
      this.hit(hitTarget);
    }
  }

  hit(enemy) {
    if (this.pierceLeft > 0) {
      if (this.hitEnemies.has(enemy)) return; // 防止重复命中同一敌人
      this.pierceLeft--;
      this.hitEnemies.add(enemy);
      this.applyDamage(enemy, true);
      game.spawnPierceEffect(this.x, this.y, this.color);
      if (this.pierceLeft <= 0) this.active = false;
    } else {
      this.active = false;
      this.applyDamage(enemy, false);
    }
  }

  applyDamage(enemy, isPierce) {
    // 防御：如果敌人已死亡，跳过
    if (!enemy.active || enemy.hp <= 0) return;

    // 死神之手判定
    if (this.tower.hasInstantKill && enemy.type !== 'BOSS' && Math.random() < 0.05) {
      game.spawnDeathParticles(enemy.x, enemy.y, '#ff00ff', 25);
      game.addDmgText(enemy.x, enemy.y - 20, '即死!', '#ff00ff', true, true);
      enemy.hp = 0;
      enemy.active = false;
      this.tower.gainXP(enemy.xpReward);
      game.kills++;
      return;
    }

    let dmg = this.damage;
    // Damage is scaled at each split so later generations also lose power.

    enemy.hp -= dmg;

    // 元素效果
    if (this.element) {
      if (this.element==='chaos') {
        enemy.applyDebuff('fire',this.damage,this.tower);
        enemy.applyDebuff('ice',this.damage,this.tower);
      } else enemy.applyDebuff(this.element, this.damage, this.tower);
      this.spawnElementalHitEffect(enemy);
    }

    // 伤害显示
    if (this.isCrit && !this.isSplit) {
      game.spawnHitParticles(this.x, this.y, '#efcf7b', 15);
      game.addDmgText(enemy.x, enemy.y - 20, Math.round(dmg) + '!', '#efcf7b', true, true);
    } else {
      const color = this.element ? this.color : (this.isSplit ? '#aaa' : '#fff');
      game.spawnHitParticles(this.x, this.y, color, this.element ? 8 : 4);
      game.addDmgText(enemy.x, enemy.y - 15, '' + Math.round(dmg), color, false, this.isSplit);
    }

    // 击杀检查（确保只执行一次）
    if (enemy.hp <= 0 && enemy.active) {
      enemy.active = false;
      this.tower.gainXP(enemy.xpReward);
      game.kills++;
      game.spawnDeathParticles(enemy.x, enemy.y, enemy.color, 20);
      game.addDmgText(enemy.x, enemy.y - 30, '+' + enemy.xpReward + ' XP', '#c5d5a8');

      // 毒爆效果
      if (this.element === 'poison' || enemy.debuffs.some(d => d.type === 'poison')) {
        game.explodePoison(enemy.x, enemy.y, this.damage * 0.5, this.tower);
      }
    }

    // 命中效果也适用于穿透
    if (enemy) {
      this.postHitEffects(enemy);
    }
  }

  postHitEffects(enemy) {
    // 分裂逻辑
    if (this.tower.splitCount > 0 && this.splitGeneration < this.tower.splitTimes &&
        (this.tower.splitTimes!==2 || Math.random()<.30)) {
      this.split(enemy);
    }

    // 闪电连锁
    if ((this.element === 'lightning'||this.element==='chaos') && this.tower.chainCount > 0) {
      this.chainLightning(enemy);
    }

    // 吸血
    if (this.tower.lifeSteal > 0) {
      const heal = this.damage * this.tower.lifeSteal;
      this.tower.currentHP = Math.min(this.tower.currentHP + heal, this.tower.maxHP);
      if (heal > 1) game.spawnHealParticles(this.tower.x, this.tower.y, 3);
    }

    // 溅射
    if (this.tower.hasSplash) {
      let splashed = 0;
      for (const e of game.enemies) {
        if (e !== enemy && e.active && e.hp > 0 && dist(e, enemy) < 100 && splashed < 3) {
          const sDmg = this.damage * 0.5;
          e.hp -= sDmg;
          game.spawnHitParticles(e.x, e.y, '#88f', 4);
          game.addDmgText(e.x, e.y - 10, '' + Math.round(sDmg), '#88f');
          splashed++;
        }
      }
    }
  }

  split(originalTarget) {
    const count = this.tower.splitCount;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i + this.angle + rand(-0.2, 0.2);
      const proj = new Projectile(
        this.x, this.y,
        originalTarget,
        this.damage * this.tower.splitDamage, false, this.tower,
        {
          isSplit: true,
          splitGeneration: this.splitGeneration + 1,
          angle: angle,
          noHoming: true,
          pierce: 0
        }
      );
      game.projectiles.push(proj);
    }
    game.spawnSplitEffect(this.x, this.y);
  }

  chainLightning(firstTarget) {
    let current = firstTarget;
    let chainLeft = this.tower.chainCount;
    const chained = new Set([firstTarget]);

    while (chainLeft > 0) {
      let nearest = null, minD = 150;
      for (const e of game.enemies) {
        if (e.active && e.hp > 0 && !chained.has(e) && dist(e, current) < minD) {
          minD = dist(e, current);
          nearest = e;
        }
      }

      if (!nearest) break;

      const chainDmg = this.damage * 0.6;
      nearest.hp -= chainDmg;
      chained.add(nearest);

      game.spawnLightning(current.x, current.y, nearest.x, nearest.y);
      game.addDmgText(nearest.x, nearest.y - 10, '' + Math.round(chainDmg), '#efcf7b', false, true);

      nearest.applyDebuff('stun', 0, {slowPower: 0.3, burnDuration: 0.5});

      current = nearest;
      chainLeft--;

      if (nearest.hp <= 0 && nearest.active) {
        nearest.active = false;
        this.tower.gainXP(nearest.xpReward);
        game.kills++;
        game.spawnDeathParticles(nearest.x, nearest.y, nearest.color, 15);
      }
    }
  }

  spawnElementalHitEffect(enemy) {
    switch(this.element) {
      case 'fire': game.spawnFireParticles(this.x, this.y, 6); break;
      case 'ice': game.spawnIceParticles(this.x, this.y, 6); break;
      case 'lightning': game.spawnSparkParticles(this.x, this.y, 5); break;
      case 'poison': game.spawnPoisonParticles(this.x, this.y, 4); break;
    }
  }

  render(ctx) {
    Art.drawProjectile(ctx, this);
  }
}

// 敌人定义
const ENEMY_DEFS = {
  NORMAL: { hp: 20, speed: 40, damage: 4, xp: 5, color: '#cf997e', size: 12 },
  FAST:   { hp: 12, speed: 80, damage: 2, xp: 4, color: '#dcc17e', size: 9 },
  TANK:   { hp: 70, speed: 22, damage: 8, xp: 14, color: '#b4bb96', size: 18 },
  BOSS:   { hp: 300, speed: 16, damage: 14, xp: 60, color: '#e19a7a', size: 24 }
};

// 敌人类
class Enemy {
  constructor(type, wave) {
    const def = ENEMY_DEFS[type];
    this.type = type;
    this.x = rand(SPAWN_MARGIN, W - SPAWN_MARGIN);
    this.y = -30;

    const waveEff = Math.max(0, wave - 3);
    const hpScale = 1 + waveEff * 0.10;
    const dmgScale = 1 + waveEff * 0.06;

    this.maxHP = def.hp * hpScale;
    this.hp = this.maxHP;
    this.speed = def.speed + waveEff * 1.5;
    this.originalSpeed = this.speed;
    this.damage = def.damage * dmgScale;
    this.xpReward = def.xp + Math.floor(wave * 0.4);
    this.color = def.color;
    this.size = def.size;
    this.active = true;
    this.hitFlash = 0;
    this.wobble = rand(0, Math.PI * 2);

    this.debuffs = [];
  }

  update(dt, tower) {
    this.wobble += dt * 3;
    this.hitFlash = Math.max(0, this.hitFlash - dt * 5);

    this.updateDebuffs(dt);
    if (!this.active) return;

    const d = normalize(tower.x - this.x, tower.y - this.y);
    const sway = Math.sin(this.wobble) * 12;
    this.x += (d.x * this.speed + sway * 0.3) * dt;
    this.y += d.y * this.speed * dt;

    if (dist(this, tower) < CONTACT_RADIUS + this.size) {
      tower.takeDamage(this.damage * dt);
      this.hitFlash = 1;
    }

    // 如果超出屏幕底部，视为逃脱（可选惩罚）
    if (this.y > H + 50) {
      this.active = false;
    }
  }

  updateDebuffs(dt) {
    let isSlowed = false;
    let slowAmount = 0;

    for (let i = this.debuffs.length - 1; i >= 0; i--) {
      const d = this.debuffs[i];
      d.duration -= dt;

      switch(d.type) {
        case 'burn':
          this.hp -= d.damage * dt;
          this.hitFlash = 0.3;
          if (Math.random() < 0.2) game.spawnFireParticles(this.x, this.y, 1);
          break;
        case 'slow':
        case 'stun':
          isSlowed = true;
          slowAmount = Math.max(slowAmount, d.power || 0.4);
          break;
        case 'poison':
          this.hp -= d.damage * dt;
          if (Math.random() < 0.15) game.spawnPoisonParticles(this.x, this.y, 1);
          break;
      }

      if (d.duration <= 0) this.debuffs.splice(i, 1);
    }

    this.speed = isSlowed ? this.originalSpeed * (1 - slowAmount) : this.originalSpeed;

    // 如果Debuff导致死亡
    if (this.hp <= 0 && this.active) {
      this.active = false;
      game.tower.gainXP(this.xpReward);
      game.kills++;
      game.spawnDeathParticles(this.x, this.y, this.color, 15);
    }
  }

  applyDebuff(type, damage, source) {
    switch(type) {
      case 'fire':
        this.debuffs.push({
          type: 'burn',
          duration: source.burnDuration || 3,
          damage: source.attack * 0.25
        });
        break;
      case 'ice':
        this.debuffs.push({
          type: 'slow',
          duration: 2.5,
          power: source.slowPower || 0.4
        });
        break;
      case 'poison':
        this.debuffs.push({
          type: 'poison',
          duration: 4,
          damage: damage * 0.15
        });
        break;
      case 'stun':
        this.debuffs.push({
          type: 'stun',
          duration: source.burnDuration || 0.5,
          power: source.slowPower || 0.3
        });
        break;
    }
  }

  render(ctx) {
    Art.drawEnemy(ctx, this, game.tower);
  }
}

// 炮塔
class Tower {
  constructor() {
    this.x = W / 2;
    this.y = TOWER_Y;
    this.reset();
  }

  reset() {
    this.x = W / 2;
    this.y = TOWER_Y;
    this.maxHP = 150;
    this.currentHP = 150;
    this.attack = 15;
    this.attackSpeed = 1.3;
    this.attackRange = 240;
    this.critRate = 0.05;
    this.critDamage = 1.5;
    this.lifeSteal = 0;
    this.hasSplash = false;
    this.hasInstantKill = false;
    this.damageTakenMult = 1.0;
    this.hpRegen = 0.5;

    this.multiShot = 0;
    this.spreadAngle = 0;

    this.splitCount = 0;
    this.splitDamage = 0.4;
    this.splitTimes = 1;

    this.pierceCount = 0;

    this.elementType = null;
    this.burnDuration = 3;
    this.slowPower = 0.4;
    this.chainCount = 0;

    this.bulletSize = 1;
    this.trailLength = 6;

    this.xp = 0;
    this.level = 1;
    this.attackTimer = 0;
    this.targetAngle = -Math.PI / 2;
    this.currentAngle = -Math.PI / 2;
    this.muzzleFlash = 0;
    this.hurtFlash = 0;
  }

  get xpToNextLevel() {
    if (this.level <= 3) return 10 + (this.level - 1) * 5;
    return 20 + (this.level - 3) * 12;
  }

  update(dt, enemies) {
    // 确保attackTimer始终递减（防御性）
    this.attackTimer -= dt;

    this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 10);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 5);

    this.currentHP = Math.min(this.currentHP + this.hpRegen * dt, this.maxHP);

    let nearest = null, minD = Infinity;
    for (const e of enemies) {
      if (!e.active || e.hp <= 0) continue;
      const d = dist(this, e);
      if (d < this.attackRange && d < minD) { minD = d; nearest = e; }
    }

    if (nearest) {
      this.targetAngle = Math.atan2(nearest.y - this.y, nearest.x - this.x);
    } else {
      // 如果没有目标，缓慢回到默认角度
      const defaultAngle = -Math.PI / 2;
      let diff = defaultAngle - this.targetAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.targetAngle += diff * dt * 2;
    }

    let diff = this.targetAngle - this.currentAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.currentAngle += diff * Math.min(1, dt * 12);

    if (nearest && this.attackTimer <= 0) {
      this.fire(nearest);
      this.attackTimer = 1 / this.attackSpeed;
    }
  }

  fire(target) {
    const isCrit = Math.random() < this.critRate;
    const dmg = this.attack * (isCrit ? this.critDamage : 1);
    const bx = this.x + Math.cos(this.currentAngle) * 24;
    const by = this.y + Math.sin(this.currentAngle) * 24;

    const totalShots = 1 + this.multiShot;

    for (let i = 0; i < totalShots; i++) {
      let angle = this.currentAngle;

      if (totalShots > 1) {
        const spreadRad = (this.spreadAngle || 0) * Math.PI / 180;
        const step = totalShots > 1 ? spreadRad / (totalShots - 1) : 0;
        const offset = (i - (totalShots - 1) / 2) * step;
        angle += offset * (0.9 + Math.random() * 0.2);
      }

      const proj = new Projectile(
        bx + Math.cos(angle) * 10,
        by + Math.sin(angle) * 10,
        target, dmg, isCrit, this,
        { angle: angle }
      );
      game.projectiles.push(proj);
    }

    this.muzzleFlash = 1;
    game.screenShake = isCrit ? 5 : 2.5;
  }

  takeDamage(amount) {
    if (amount <= 0) return;
    this.currentHP -= amount * this.damageTakenMult;
    if (amount > 0.5) this.hurtFlash = 1;
    if (this.currentHP <= 0) {
      this.currentHP = 0;
      game.state = STATES.GAME_OVER;
    }
  }

  gainXP(amount) {
    if (amount < 0) return;
    this.xp += amount;
    if (this.xp >= this.xpToNextLevel && game.state === STATES.PLAYING) {
      this.xp -= this.xpToNextLevel;
      this.level++;
      this.currentHP = Math.min(this.currentHP + this.maxHP * 0.15, this.maxHP);
      game.triggerCardSelection();
      game.spawnLevelUpParticles();
    }
  }

  render(ctx) {
    Art.drawTower(ctx, this, game.totalTime);
  }
}

// 卡牌数据库
const CARDS = [
  { id:'C01', name:'锋利子弹', rarity:'common', icon:'🔫', desc:'攻击力 +5', apply(t){ t.attack+=5; }},
  { id:'C02', name:'强化装甲', rarity:'common', icon:'🛡️', desc:'最大生命 +25', apply(t){ t.maxHP+=25; t.currentHP+=25; }},
  { id:'C03', name:'快速射击', rarity:'common', icon:'⚡', desc:'攻速 +15%', apply(t){ t.attackSpeed*=1.15; }},
  { id:'C04', name:'鹰眼镜片', rarity:'common', icon:'🔭', desc:'攻击范围 +40', apply(t){ t.attackRange+=40; }},
  { id:'C05', name:'急救包', rarity:'common', icon:'💊', desc:'完全恢复生命', apply(t){ t.currentHP=t.maxHP; }},
  { id:'C16', name:'生命活力', rarity:'common', icon:'💚', desc:'每秒回血 +1', apply(t){ t.hpRegen+=1; }},

  { id:'C06', name:'穿甲弹', rarity:'rare', icon:'💥', desc:'攻击力 +12', apply(t){ t.attack+=12; }},
  { id:'C07', name:'涡轮引擎', rarity:'rare', icon:'🌀', desc:'攻速 +30%', apply(t){ t.attackSpeed*=1.30; }},
  { id:'C08', name:'暴击训练', rarity:'rare', icon:'🎯', desc:'暴击率加10个百分点，上限100%', apply(t){ t.critRate=Math.min(1,t.critRate+0.10); }},
  { id:'C09', name:'致命打击', rarity:'rare', icon:'☠️', desc:'暴击伤害 +30%', apply(t){ t.critDamage+=0.3; }},
  { id:'C10', name:'生命之泉', rarity:'rare', icon:'💖', desc:'最大生命 +50', apply(t){ t.maxHP+=50; t.currentHP+=50; }},

  { id:'C11', name:'连锁闪电', rarity:'epic', icon:'⚡', desc:'溅射附近最多3个敌人，造成一半伤害', apply(t){ t.hasSplash=true; }},
  { id:'C12', name:'吸血弹头', rarity:'epic', icon:'🧛', desc:'命中时回复伤害量的10%', apply(t){ t.lifeSteal+=0.10; }},
  { id:'C13', name:'狂暴模式', rarity:'epic', icon:'😡', desc:'攻速×1.5 受伤+20%', apply(t){ t.attackSpeed*=1.5; t.damageTakenMult+=0.2; }},
  { id:'C14', name:'钢铁堡垒', rarity:'epic', icon:'🏰', desc:'生命×1.5 攻速×0.85', apply(t){ t.maxHP=Math.floor(t.maxHP*1.5); t.currentHP=Math.floor(t.currentHP*1.5); t.attackSpeed*=0.85; }},
  { id:'C15', name:'死神之手', rarity:'epic', icon:'💀', desc:'命中时有5%几率秒杀普通敌人', apply(t){ t.hasInstantKill=true; }},

  { id:'C17', name:'双发装置', rarity:'rare', icon:'🔫', desc:'每轮多射1发，单发伤害减8%', apply(t){ t.multiShot++; t.attack*=0.92; }},
  { id:'C18', name:'散射模式', rarity:'epic', icon:'📐', desc:'每轮多射2发，向两侧散射，攻速减10%', apply(t){ t.multiShot+=2; t.spreadAngle=15; t.attackSpeed*=0.9; }},
  { id:'C19', name:'弹幕风暴', rarity:'legendary', icon:'🌪️', desc:'每轮多射4发，扇形散射，单发伤害减30%', apply(t){ t.multiShot+=4; t.spreadAngle=30; t.attack*=0.7; t.bulletSize=0.8; }},

  { id:'C20', name:'分裂弹头', rarity:'epic', icon:'⚛️', desc:'命中后分裂成2片，各造成40%伤害', apply(t){ t.splitCount=2; t.splitDamage=0.4; t.splitTimes=1; }},
  { id:'C21', name:'弹弹乐', rarity:'rare', icon:'🎱', desc:'30%几率弹射，最多2次，每次伤害减20%', apply(t){ t.splitCount=1; t.splitDamage=0.8; t.splitTimes=2; }},
  { id:'C22', name:'无限裂变', rarity:'legendary', icon:'♾️', desc:'每次分裂成2片，伤害减35%，最多3次', apply(t){ t.splitCount=2; t.splitDamage=0.65; t.splitTimes=3; }},

  { id:'C23', name:'燃烧弹', rarity:'epic', icon:'🔥', desc:'灼烧3秒，每秒造成攻击力25%的伤害', apply(t){ t.elementType='fire'; t.bulletSize=1.2; t.trailLength=8; }},
  { id:'C24', name:'霜冻核心', rarity:'epic', icon:'❄️', desc:'减速敌人40%，持续2.5秒', apply(t){ t.elementType='ice'; t.slowPower=0.4; }},
  { id:'C25', name:'雷电法王', rarity:'legendary', icon:'⚡', desc:'攻速+10%，闪电最多连锁3人，伤害60%', apply(t){ t.elementType='lightning'; t.chainCount=3; t.attackSpeed*=1.1; t.trailLength=4; }},
  { id:'C26', name:'剧毒瘟疫', rarity:'epic', icon:'☠️', desc:'命中使敌人中毒，击杀时毒爆造成一半伤害', apply(t){ t.elementType='poison'; }},

  { id:'C27', name:'元素混沌', rarity:'legendary', icon:'🌈', desc:'同时附加火冰雷，攻速-20%', apply(t){ t.elementType='chaos'; t.slowPower=0.3; t.chainCount=2; t.attackSpeed*=0.8; t.bulletSize=1.3; }},
  { id:'C28', name:'无限火力', rarity:'legendary', icon:'🔁', desc:'攻击+30%，一发最多穿透99人', apply(t){ t.pierceCount=99; t.attack*=1.3; t.bulletSize=1.5; t.trailLength=10; }}
];

const RARITY_LABELS = { common:'普通', rare:'稀有', epic:'史诗', legendary:'传说' };

// DDA 波次配置
function getWaveConfig(wave) {
  let normals, fasts, tanks, bosses, interval;
  if (wave === 1)      { normals=2; fasts=0; tanks=0; bosses=0; interval=2.0; }
  else if (wave === 2) { normals=3; fasts=0; tanks=0; bosses=0; interval=1.8; }
  else if (wave === 3) { normals=4; fasts=1; tanks=0; bosses=0; interval=1.6; }
  else if (wave === 4) { normals=4; fasts=2; tanks=0; bosses=0; interval=1.4; }
  else if (wave === 5) { normals=5; fasts=2; tanks=1; bosses=0; interval=1.3; }
  else {
    normals = 4 + Math.floor(wave * 1.3);
    fasts   = Math.floor(wave * 0.7);
    tanks   = Math.max(0, Math.floor((wave - 4) / 2));
    bosses  = (wave % 8 === 0) ? 1 + Math.floor(wave/20) : 0;
    interval = Math.max(0.35, 1.2 - wave * 0.03);
  }
  const queue = [];
  for (let i = 0; i < normals; i++) queue.push('NORMAL');
  for (let i = 0; i < fasts; i++)   queue.push('FAST');
  for (let i = 0; i < tanks; i++)   queue.push('TANK');
  for (let i = 0; i < bosses; i++)  queue.push('BOSS');
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  return { queue, interval };
}

// 主游戏对象
const game = {
  state: STATES.TITLE,
  tower: new Tower(),
  enemies: [],
  projectiles: [],
  particles: [],
  dmgTexts: [],
  lightningEffects: [],
  wave: 0, kills: 0, totalTime: 0,
  spawnQueue: [], spawnTimer: 0, spawnInterval: 1,
  waveBreak: false, waveBreakTimer: 0,
  cardCandidates: [],
  screenShake: 0,
  lastTime: 0,
  paused: false, helpOpen: false, modules: [],

  reset() {
    this.tower.reset();
    this.enemies = []; this.projectiles = [];
    this.particles = []; this.dmgTexts = [];
    this.lightningEffects = [];
    this.wave = 0; this.kills = 0; this.totalTime = 0;
    this.spawnQueue = []; this.spawnTimer = 0;
    this.waveBreak = false; this.waveBreakTimer = 1.5;
    this.cardCandidates = []; this.screenShake = 0;
    this.paused = false; this.modules = [];
    this.state = STATES.PLAYING;
    this.startNextWave();
  },

  startNextWave() {
    this.wave++;
    const cfg = getWaveConfig(this.wave);
    this.spawnQueue = cfg.queue;
    this.spawnInterval = cfg.interval;
    this.spawnTimer = 1.0;
    this.waveBreak = false;
  },

  triggerCardSelection() {
    this.cardCandidates = this.pickRandomCards(3);
    this.state = STATES.CARD_SELECT;
  },

  pickRandomCards(count) {
    const result = [];
    const hasLegendary = this.tower.level >= 8 && Math.random() < 0.25;

    for (let i = 0; i < count; i++) {
      let rarity;
      const roll = Math.random();

      if (hasLegendary && i === 0) {
        rarity = 'legendary';
      } else {
        rarity = roll < 0.10 ? 'epic' : roll < 0.40 ? 'rare' : 'common';
      }

      const pool = CARDS.filter(c => c.rarity === rarity && !result.includes(c)
        && !(c.id==='C05' && this.tower.currentHP===this.tower.maxHP)
        && !(c.id==='C08' && this.tower.critRate>=1)
        && !(c.id==='C04' && this.tower.attackRange>=Math.hypot(W,H))
        && !(c.id==='C15' && this.tower.hasInstantKill)
        && !(c.id==='C11' && this.tower.hasSplash)
        && !(c.id==='C23' && this.tower.elementType==='fire')
        && !(c.id==='C24' && this.tower.elementType==='ice')
        && !(c.id==='C26' && this.tower.elementType==='poison')
        && !(c.id==='C27' && this.tower.elementType==='chaos')
        && !(c.id==='C20' && this.tower.splitTimes===1 && this.tower.splitCount===2)
        && !(c.id==='C21' && this.tower.splitTimes===2)
        && !(c.id==='C22' && this.tower.splitTimes===3));
      result.push(randPick(pool.length?pool:CARDS.filter(c=>['C01','C02','C03','C06','C07'].includes(c.id)&&!result.includes(c))));
    }
    return result;
  },

  selectCard(index) {
    if (index >= 0 && index < this.cardCandidates.length) {
      const selected = this.cardCandidates[index];
      selected.apply(this.tower);
      this.modules.push(selected);
      this.state = STATES.PLAYING;
      this.cardCandidates = [];
      GameUI.showReward(selected);
      this.tower.gainXP(0);
    }
  },

  // 特效生成函数
  spawnHitParticles(x, y, color, n) {
    if (this.particles.length < MAX_PARTICLES)
      this.particles.push(new Particle(x, y, 0, 0, 0.22, 10, color, 'ring', false));
    for (let i = 0; i < n && this.particles.length < MAX_PARTICLES; i++)
      this.particles.push(new Particle(x, y, rand(-100, 100), rand(-100, 100), rand(0.2, 0.5), rand(2, 4), color));
  },

  spawnDeathParticles(x, y, color, n) {
    if (this.particles.length < MAX_PARTICLES)
      this.particles.push(new Particle(x, y, 0, 0, 0.42, 24, color, 'ring', false));
    for (let i = 0; i < n && this.particles.length < MAX_PARTICLES; i++)
      this.particles.push(new Particle(x, y, rand(-150, 150), rand(-200, 50), rand(0.4, 1.0), rand(3, 6), color, Math.random()>0.5?'circle':'rect'));
  },

  spawnHealParticles(x, y, n) {
    for (let i = 0; i < n && this.particles.length < MAX_PARTICLES; i++)
      this.particles.push(new Particle(x+rand(-20,20), y, rand(-30,30), rand(-80,-40), rand(0.4,0.8), rand(3,5), '#a0d9b8', 'circle', false));
  },

  spawnLevelUpParticles() {
    for (let i = 0; i < 30 && this.particles.length < MAX_PARTICLES; i++) {
      const a = (i/30)*Math.PI*2;
      this.particles.push(new Particle(this.tower.x, this.tower.y, Math.cos(a)*150, Math.sin(a)*150, rand(0.6,1.2), rand(3,6), '#e5b777'));
    }
  },

  spawnFireParticles(x, y, n) {
    for (let i = 0; i < n && this.particles.length < MAX_PARTICLES; i++) {
      const angle = rand(0, Math.PI*2);
      const speed = rand(20, 60);
      this.particles.push(new Particle(x, y, Math.cos(angle)*speed, Math.sin(angle)*speed - 40, rand(0.4,0.9), rand(3,7), randPick(['#ed9366','#e5b777','#f4d696']), 'circle', false));
    }
  },

  spawnIceParticles(x, y, n) {
    for (let i = 0; i < n && this.particles.length < MAX_PARTICLES; i++) {
      this.particles.push(new Particle(x, y, rand(-50,50), rand(-50,50), rand(0.5,1.2), rand(2,5), randPick(['#9edbd8','#b8dbbd','#e3ece0']), 'rect', false));
    }
  },

  spawnSparkParticles(x, y, n) {
    for (let i = 0; i < n && this.particles.length < MAX_PARTICLES; i++) {
      const angle = rand(0, Math.PI*2);
      const speed = rand(100, 200);
      this.particles.push(new Particle(x, y, Math.cos(angle)*speed, Math.sin(angle)*speed, rand(0.1,0.3), rand(2,4), '#efcf7b', 'circle', false));
    }
  },

  spawnPoisonParticles(x, y, n) {
    for (let i = 0; i < n && this.particles.length < MAX_PARTICLES; i++) {
      this.particles.push(new Particle(x, y, rand(-30,30), rand(-60,-20), rand(0.5,1.0), rand(4,8), '#b0c78c', 'circle', false));
    }
  },

  spawnSplitEffect(x, y) {
    for (let i = 0; i < 10; i++) {
      const angle = (i/10)*Math.PI*2;
      this.particles.push(new Particle(x, y, Math.cos(angle)*120, Math.sin(angle)*120, 0.3, 3, '#fff', 'circle', false));
    }
  },

  spawnPierceEffect(x, y, color) {
    this.particles.push(new Particle(x, y, 0, 0, 0.15, 15, color, 'circle', false));
  },

  spawnLightning(x1, y1, x2, y2) {
    const points = [{x:x1, y:y1}];
    const segments = 6;
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      points.push({
        x: lerp(x1, x2, t) + rand(-25, 25),
        y: lerp(y1, y2, t) + rand(-25, 25)
      });
    }
    points.push({x:x2, y:y2});
    this.lightningEffects.push(new LightningEffect(points, '#efcf7b'));
  },

  explodePoison(x, y, damage, source) {
    for (const e of this.enemies) {
      if (e.active && e.hp > 0 && dist(e, {x,y}) < 100) {
        const dmg = damage;
        e.hp -= dmg;
        e.applyDebuff('poison', dmg, source);
        this.addDmgText(e.x, e.y - 10, '' + Math.round(dmg), '#b0c78c');

        if (e.hp <= 0 && e.active) {
          e.active = false;
          this.tower.gainXP(e.xpReward);
          this.kills++;
          this.spawnDeathParticles(e.x, e.y, e.color, 10);
        }
      }
    }
    this.spawnPoisonParticles(x, y, 15);
  },

  addDmgText(x, y, text, color, big=false, isCrit=false) {
    if (this.dmgTexts.length >= MAX_DAMAGE_TEXTS) this.dmgTexts.shift();
    this.dmgTexts.push(new DamageText(x+rand(-15,15), y, text, color, big, isCrit));
  },

  update(dt) {
    if (this.state !== STATES.PLAYING || this.paused || this.helpOpen) return;
    this.totalTime += dt;
    this.screenShake = Math.max(0, this.screenShake - dt * 12);

    // 性能保护：限制子弹数量（保留最新的）
    if (this.projectiles.length > MAX_PROJECTILES) {
      this.projectiles.splice(0, this.projectiles.length - MAX_PROJECTILES);
    }

    if (this.waveBreak) {
      this.waveBreakTimer -= dt;
      this.tower.currentHP = Math.min(this.tower.currentHP + this.tower.maxHP * 0.08 * dt, this.tower.maxHP);
      if (this.waveBreakTimer <= 0) this.startNextWave();
    }

    if (!this.waveBreak && this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.enemies.push(new Enemy(this.spawnQueue.pop(), this.wave));
        this.spawnTimer = this.spawnInterval;
      }
    }

    if (!this.waveBreak && this.spawnQueue.length === 0 && !this.enemies.some(e => e.active)) {
      this.waveBreak = true;
      this.waveBreakTimer = 3.5;
    }

    this.tower.update(dt, this.enemies);

    for (const e of this.enemies) if (e.active && this.state===STATES.PLAYING) e.update(dt, this.tower);
    for (const p of this.projectiles) if (p.active && this.state===STATES.PLAYING) p.update(dt);
    for (const p of this.particles) if (p.active) p.update(dt);
    for (const t of this.dmgTexts) if (t.active) t.update(dt);
    for (const l of this.lightningEffects) if (l.active) l.update(dt);

    this.enemies = this.enemies.filter(e => e.active);
    this.projectiles = this.projectiles.filter(p => p.active);
    this.particles = this.particles.filter(p => p.active);
    this.dmgTexts = this.dmgTexts.filter(t => t.active);
    this.lightningEffects = this.lightningEffects.filter(l => l.active);
  },

  render() {
    Art.render(this, ctx);
  }
};

const GameUI = (() => {
  const elements = Object.fromEntries(
    Array.from(document.querySelectorAll('[id]')).map(element => [element.id, element])
  );
  const previousValues = new Map();
  let previousScreen = '';
  let previousCards = null;
  let previousModuleCount = -1;
  let nextUpdate = 0;
  let toastTimer = null;
  let returnFocus = null;

  document.querySelectorAll('[data-icon]').forEach(element => {
    element.innerHTML = Art.icon(element.dataset.icon);
  });

  function text(id, value) {
    const normalized = String(value);
    if (previousValues.get(id) === normalized) return;
    elements[id].textContent = normalized;
    previousValues.set(id, normalized);
  }

  function percent(id, value) {
    const normalized = `${Math.max(0, Math.min(100, value)).toFixed(2)}%`;
    if (previousValues.get(id) === normalized) return;
    elements[id].style.width = normalized;
    previousValues.set(id, normalized);
  }

  function show(id, visible) {
    if (elements[id].hidden === !visible) return;
    elements[id].hidden = !visible;
  }

  function formatTime(seconds) {
    return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  }

  function focusFirst(id) {
    const target = id === 'playing' ? canvas : elements[id].querySelector('button');
    target?.focus({ preventScroll: true });
  }

  function activeDialog() {
    if (game.helpOpen) return elements['help-screen'];
    if (game.state === STATES.CARD_SELECT) return elements['upgrade-screen'];
    if (game.state === STATES.GAME_OVER) return elements['end-screen'];
    if (game.paused) return elements['pause-screen'];
    return null;
  }

  function renderCards(cards) {
    elements['card-grid'].replaceChildren();
    cards.forEach((card, index) => {
      const button = document.createElement('button');
      button.className = 'upgrade-card';
      button.style.setProperty('--rarity', Art.rarity[card.rarity]);
      button.setAttribute('aria-label', `${RARITY_LABELS[card.rarity]}强化：${card.name}，${card.desc}`);
      button.innerHTML = `<span class="card-rarity">${RARITY_LABELS[card.rarity]}<small>${card.id}</small></span><span class="card-illustration">${Art.icon(Art.cardIcons[card.id])}</span><span class="card-name">${card.name}</span><span class="card-description">${card.desc}</span><span class="card-select"><span>装配强化 ↗</span><kbd>${index + 1}</kbd></span>`;
      button.addEventListener('click', () => {
        if (game.state === STATES.CARD_SELECT && !game.helpOpen) {
          game.selectCard(index);
          update(game, true);
        }
      });
      elements['card-grid'].append(button);
    });
  }

  function renderModules(modules) {
    const loadout = elements.loadout;
    loadout.replaceChildren();
    if (!modules.length) {
      loadout.innerHTML = '<span class="empty-loadout">暂无强化模块<br><small>升级后装配第一张卡牌</small></span>';
      return;
    }
    const grouped = new Map();
    for (const card of modules) {
      const entry = grouped.get(card.id) || { card, count: 0 };
      entry.count++;
      grouped.set(card.id, entry);
    }
    for (const { card, count } of grouped.values()) {
      const chip = document.createElement('span');
      chip.className = 'module-chip';
      chip.style.setProperty('--rarity', Art.rarity[card.rarity]);
      chip.title = `${card.name} ×${count}：${card.desc}`;
      chip.setAttribute('aria-label', chip.title);
      chip.innerHTML = `${Art.icon(Art.cardIcons[card.id])}${count > 1 ? `<b>${count}</b>` : ''}`;
      loadout.append(chip);
    }
  }

  function update(gameState, force = false) {
    const now = performance.now();
    const screen = gameState.helpOpen ? 'help-screen'
      : gameState.state === STATES.TITLE ? 'title-screen'
      : gameState.state === STATES.CARD_SELECT ? 'upgrade-screen'
      : gameState.state === STATES.GAME_OVER ? 'end-screen'
      : gameState.paused ? 'pause-screen' : 'playing';
    const changedScreen = screen !== previousScreen;
    if (!force && !changedScreen && now < nextUpdate) return;
    nextUpdate = now + 100;
    const tower = gameState.tower;
    const deployed = gameState.state !== STATES.TITLE;
    show('title-screen', gameState.state === STATES.TITLE);
    show('upgrade-screen', gameState.state === STATES.CARD_SELECT);
    show('end-screen', gameState.state === STATES.GAME_OVER);
    show('pause-screen', gameState.paused && gameState.state === STATES.PLAYING);
    show('help-screen', gameState.helpOpen);
    if (screen !== 'playing') show('reward-toast', false);
    elements['upgrade-screen'].inert = gameState.helpOpen;
    elements['pause-screen'].inert = gameState.helpOpen;
    elements['end-screen'].inert = gameState.helpOpen;
    elements['title-screen'].inert = gameState.helpOpen;
    show('hud', deployed);
    show('combat-dock', deployed);
    elements['pause-button'].disabled = gameState.state !== STATES.PLAYING;
    const paused = gameState.paused || gameState.helpOpen || gameState.state === STATES.CARD_SELECT;
    text('telemetry-status', !deployed ? '等待部署' : gameState.state === STATES.GAME_OVER ? '链路中断' : paused ? '战术暂停' : '哨塔在线 / 自动索敌');
    elements['telemetry-status'].parentElement.classList.toggle('offline', gameState.state === STATES.GAME_OVER);
    text('combat-status', paused ? '战术暂停' : gameState.waveBreak ? '修复装甲' : '自动战斗');
    text('wave-value', String(gameState.wave).padStart(2, '0'));
    text('level-value', `LV. ${String(tower.level).padStart(2, '0')}`);
    text('hp-value', `${Math.ceil(tower.currentHP)} / ${Math.ceil(tower.maxHP)}`);
    percent('hp-fill', tower.currentHP / tower.maxHP * 100);
    elements['hp-fill'].parentElement.classList.toggle('low', tower.currentHP < tower.maxHP * .25);
    percent('xp-fill', tower.xp / tower.xpToNextLevel * 100);
    text('xp-value', `${Math.floor(tower.xp)} / ${tower.xpToNextLevel}`);
    text('kills-value', gameState.kills);
    text('time-value', formatTime(gameState.totalTime));
    text('attack-value', Math.round(tower.attack));
    text('speed-value', tower.attackSpeed.toFixed(2));
    text('crit-value', `${Math.round(tower.critRate * 100)}%`);
    text('range-value', Math.round(tower.attackRange));
    text('battle-attack', `火力 ${Math.round(tower.attack)}${tower.multiShot ? ` ×${tower.multiShot + 1}` : ''}`);
    text('battle-speed', `攻速 ${tower.attackSpeed.toFixed(2)}/s`);
    text('battle-crit', `暴击 ${Math.round(tower.critRate * 100)}%`);
    const elementNames = { chaos:'冰火雷', fire:'灼烧弹药', ice: '霜冻核心', lightning: '雷电连锁', poison: '剧毒弹药' };
    const elementKey = tower.elementType || 'standard';
    if (previousValues.get('element') !== elementKey) {
      elements['element-badge'].innerHTML = tower.elementType ? `${Art.icon(tower.elementType)} ${elementNames[tower.elementType]}` : '<i></i> 标准弹药';
      elements['element-badge'].style.color = Art.palette[tower.elementType] || '';
      previousValues.set('element', elementKey);
    }
    show('battle-message', gameState.waveBreak && screen === 'playing');
    if (gameState.waveBreak) {
      const remaining = Math.ceil(gameState.waveBreakTimer);
      if (previousValues.get('break') !== `${gameState.wave}:${remaining}`) {
        elements['battle-message'].innerHTML = `第 ${gameState.wave} 波已肃清<small>装甲修复中 · ${remaining}s 后迎战下一波</small>`;
        previousValues.set('break', `${gameState.wave}:${remaining}`);
      }
    }
    if (gameState.state === STATES.CARD_SELECT && previousCards !== gameState.cardCandidates) {
      renderCards(gameState.cardCandidates);
      previousCards = gameState.cardCandidates;
    }
    text('upgrade-level', String(tower.level).padStart(2, '0'));
    if (force || previousModuleCount !== gameState.modules.length) {
      renderModules(gameState.modules);
      text('module-count', String(gameState.modules.length).padStart(2, '0'));
      previousModuleCount = gameState.modules.length;
    }
    if (gameState.state === STATES.GAME_OVER) {
      text('end-wave', String(gameState.wave).padStart(2, '0'));
      text('end-kills', gameState.kills);
      text('end-time', formatTime(gameState.totalTime));
      text('end-level', `炮塔等级 LV. ${String(tower.level).padStart(2, '0')}`);
    }
    if (changedScreen) {
      previousScreen = screen;
      if (screen !== 'help-screen') focusFirst(screen);
    }
  }

  function start() {
    clearTimeout(toastTimer);
    show('reward-toast', false);
    game.reset();
    update(game, true);
  }

  function togglePause() {
    if (game.state !== STATES.PLAYING || game.helpOpen) return;
    game.paused = !game.paused;
    update(game, true);
  }

  function openHelp() {
    returnFocus = document.activeElement;
    game.helpOpen = true;
    update(game, true);
    focusFirst('help-screen');
  }

  function closeHelp() {
    game.helpOpen = false;
    update(game, true);
    if (returnFocus && !returnFocus.closest('[hidden]')) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  function showReward(card) {
    clearTimeout(toastTimer);
    elements['reward-toast'].innerHTML = `${Art.icon(Art.cardIcons[card.id])}<span>已装配 · ${card.name}</span>`;
    show('reward-toast', true);
    toastTimer = setTimeout(() => show('reward-toast', false), 2200);
  }

  elements['start-button'].addEventListener('click', start);
  elements['restart-button'].addEventListener('click', start);
  elements['pause-button'].addEventListener('click', togglePause);
  elements['resume-button'].addEventListener('click', togglePause);
  elements['help-button'].addEventListener('click', openHelp);
  elements['close-help-button'].addEventListener('click', closeHelp);
  elements['help-done-button'].addEventListener('click', closeHelp);
  canvas.addEventListener('pointerdown', () => canvas.focus({ preventScroll: true }));

  document.addEventListener('keydown', event => {
    if (document.querySelector('dialog[open]')||document.getElementById('outpost').hidden) return;
    const dialog = activeDialog();
    if (event.key === 'Tab' && dialog) {
      const buttons = Array.from(dialog.querySelectorAll('button:not(:disabled)'));
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault(); first?.focus();
      }
      return;
    }
    if (event.key === 'Escape') {
      if (game.helpOpen) closeHelp();
      else if (game.state === STATES.PLAYING) togglePause();
      return;
    }
    if (game.helpOpen) return;
    if (event.key === 'Enter' && (game.state === STATES.TITLE || game.state === STATES.GAME_OVER)) {
      if (event.target.closest('button, a')) return;
      event.preventDefault(); start(); return;
    }
    if (event.code === 'Space' && game.state === STATES.PLAYING && !event.target.closest('button,a')) {
      event.preventDefault();
      if (!event.repeat) togglePause();
      return;
    }
    if (game.state === STATES.CARD_SELECT && /^[123]$/.test(event.key)) {
      event.preventDefault();
      if (!event.repeat) {
        game.selectCard(Number(event.key) - 1);
        update(game, true);
      }
      return;
    }
    if (game.state !== STATES.PLAYING || game.paused) return;
    const move = {
      w: [0, -8], W: [0, -8], ArrowUp: [0, -8],
      s: [0, 8], S: [0, 8], ArrowDown: [0, 8],
      a: [-8, 0], A: [-8, 0], ArrowLeft: [-8, 0],
      d: [8, 0], D: [8, 0], ArrowRight: [8, 0]
    }[event.key];
    if (!move) return;
    event.preventDefault();
    game.tower.x = clamp(game.tower.x + move[0], 40, W - 40);
    game.tower.y = clamp(game.tower.y + move[1], TOWER_Y - 80, H - 45);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state === STATES.PLAYING && !game.paused) {
      game.paused = true;
      update(game, true);
    }
  });

  return { update, showReward };
})();

GameUI.update(game, true);

// SUMOMO host. Save at simulation boundaries and throttle unchanged frames while paused.
let onCheckpoint, lastTick=-1, lastState='', lastFrame=0, input=null, frameId=0
function phase(){
  return [game.state,game.wave,game.paused,game.modules.length,game.waveBreak].join(':')
}
function checkpoint(force=false){
  if(!onCheckpoint||game.state===STATES.TITLE)return
  const state=phase(),elapsed=game.totalTime
  if(state===lastState&&(lastTick===elapsed||!force&&elapsed-lastTick<3))return
  const important=state!==lastState||force
  lastState=state
  lastTick=elapsed
  onCheckpoint(toCheckpoint(game,Date.now()),important)
}
function tick(ts) {
  const live=game.state===STATES.PLAYING&&!game.paused&&!game.helpOpen&&!document.hidden
  const dt=Math.max(0,Math.min((ts-game.lastTime)/1000,.05))
  game.lastTime=ts
  if(live||phase()!==lastState||ts-lastFrame>1000/(game.state===STATES.TITLE?24:4)){
    if(live)game.update(dt)
    game.render()
    checkpoint()
    lastFrame=ts
  }
  frameId=requestAnimationFrame(tick)
}
function restored(c){
  restoreCheckpoint(game,c,{Tower,Enemy,Projectile,CARDS})
  lastState=phase()
  lastTick=game.totalTime
  document.querySelector('#resume-label').textContent=`第 ${game.wave} 波 · 已装配 ${game.modules.length} 项强化`
  GameUI.update(game,true)
  game.render()
}
function pause(){
  if(game.state===STATES.PLAYING)game.paused=true
  GameUI.update(game,true)
  checkpoint(true)
}
function startRun(){
  game.helpOpen=false
  game.reset()
  GameUI.update(game,true)
  lastState=''
  checkpoint(true)
}
function mount(c,write){
  onCheckpoint=write
  if(c)restored(c)
  game.lastTime=performance.now()
  frameId=requestAnimationFrame(tick)
  return {restore:restored,pause,newGame:startRun,save:()=>checkpoint(true),stop(){cancelAnimationFrame(frameId);onCheckpoint=null;game.paused=true}}
}
canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||game.state!==STATES.PLAYING||game.paused||game.helpOpen||e.button!==0)return
  input={id:e.pointerId,x:e.clientX,y:e.clientY,tx:game.tower.x,ty:game.tower.y}
  canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==input?.id||game.state!==STATES.PLAYING||game.paused||game.helpOpen)return
  const rect=canvas.getBoundingClientRect()
  game.tower.x=clamp(input.tx+(e.clientX-input.x)*W/rect.width,40,W-40)
  game.tower.y=clamp(input.ty+(e.clientY-input.y)*H/rect.height,TOWER_Y-80,H-45)
})
canvas.addEventListener('lostpointercapture',()=>{input=null})
document.addEventListener('click',()=>checkpoint(),false)
document.addEventListener('keydown',()=>checkpoint(),false)
export {mount}
