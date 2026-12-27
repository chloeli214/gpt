/* Painted animation layers for the 1536 × 1024 Mallang Land map. */
(() => {
  'use strict';
  if (!window.customElements || customElements.get('mallang-scenery')) return;

  const width = 1536;
  const height = 1024;
  const circle = Math.PI * 2;
  const source = document.currentScript?.src || new URL('assets/park/scenery.js', document.baseURI);
  const asset = name => new URL(name, source).href;
  const frames = {
    engine: [0, 0, 155, 103], coach: [160, 0, 115, 80],
    horse: [280, 0, 68, 67], cabin: [352, 0, 51, 47],
    hub: [408, 0, 51, 47], column: [0, 110, 111, 84], booth: [120, 110, 94, 72]
  };

  function loadImage(name) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = asset(name);
    });
  }

  let artwork;
  function loadArtwork() {
    if (!artwork) {
      artwork = Promise.all([loadImage('ride-pieces.webp'), loadImage('ride-background.webp')])
        .catch(error => { artwork = undefined; throw error; });
    }
    return artwork;
  }

  function sprite(ctx, sheet, name, x, y, w = frames[name][2], h = frames[name][3]) {
    ctx.drawImage(sheet, ...frames[name], x, y, w, h);
  }

  function line(ctx, x1, y1, x2, y2, color, weight) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  function ellipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, circle);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function wheel(ctx, sheet, seconds) {
    const x = 778;
    const y = 102;
    const rx = 103;
    const ry = 91;
    const angle = seconds * circle / 105;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.rotate(angle);
    for (const [radius, weight, ink] of [
      [103, 6.8, '#a96645'], [103, 4.5, '#ee9381'], [101.5, 1.1, '#ffe5a4'],
      [60.5, 3.6, '#c3785b'], [60, 1.7, '#f4ab8f']
    ]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, circle);
      ctx.strokeStyle = ink;
      ctx.lineWidth = weight;
      ctx.stroke();
    }
    for (let i = 0; i < 10; i++) {
      const a = i * circle / 10 - Math.PI / 2;
      const edgeX = Math.cos(a) * rx;
      const edgeY = Math.sin(a) * rx;
      line(ctx, 0, 0, edgeX, edgeY, '#b47d4e', 4.8);
      line(ctx, 0, 0, edgeX, edgeY, '#ffe4a1', 2.8);
      const brace = a + circle / 20;
      line(ctx, Math.cos(brace) * 58, Math.sin(brace) * 58, edgeX, edgeY, '#eeab81', 1.6);
    }
    ctx.restore();
    for (let i = 0; i < 10; i++) {
      const a = angle + i * circle / 10 - Math.PI / 2;
      const cx = x + Math.cos(a) * rx;
      const cy = y + Math.sin(a) * ry;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(seconds * 0.53 + i * 1.7) * 0.014);
      sprite(ctx, sheet, 'cabin', -24.2, -3.2, 47.5, 43.8);
      ctx.restore();
    }
    sprite(ctx, sheet, 'hub', x - 22.7, y - 20.5, 45.5, 42);
    sprite(ctx, sheet, 'booth', 734, 187);
  }

  function carouselHorse(ctx, sheet, horse) {
    const { x, y, depth, direction, scale } = horse;
    const poleTop = 371 + (1 - Math.abs((x - 645) / 98)) * 6;
    const poleBase = 444 + depth * 8;
    line(ctx, x, poleTop, x, poleBase, '#ae7739', 2.9);
    line(ctx, x - 0.4, poleTop, x - 0.4, poleBase, '#ffe394', 1.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(direction * scale, scale);
    sprite(ctx, sheet, 'horse', -34, -34);
    ctx.restore();
  }

  function carousel(ctx, sheet, seconds) {
    const riders = [];
    for (let i = 0; i < 6; i++) {
      const a = seconds * circle / 35 + i * circle / 6 + 0.44;
      const depth = Math.sin(a);
      const across = Math.cos(a);
      riders.push({
        x: 645 + across * 99,
        y: 414 + depth * 10 + Math.sin(seconds * 1.2 + i * 1.5) * 2.2,
        depth,
        direction: (depth >= 0 ? 1 : -1) * Math.max(0.46, Math.abs(depth)),
        scale: 0.80 + depth * 0.13
      });
    }
    riders.sort((a, b) => a.depth - b.depth);
    for (const rider of riders) if (rider.depth < 0) carouselHorse(ctx, sheet, rider);
    sprite(ctx, sheet, 'column', 590, 366);
    for (const rider of riders) if (rider.depth >= 0) carouselHorse(ctx, sheet, rider);
  }

  // The first and last few metres disappear behind the bridge planting and station.
  const rail = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  rail.setAttribute('d', 'M 820 772 C 909 770 1046 774 1131 791 C 1190 803 1220 821 1211 845 C 1199 874 1141 887 1045 893 C 914 900 775 895 644 906 C 492 917 383 934 314 951 C 244 971 194 968 141 946 C 100 930 85 918 103 902 C 121 886 151 881 194 876');
  let routeLength;
  function train(ctx, sheet, seconds) {
    if (!routeLength) routeLength = rail.getTotalLength();
    if (!routeLength) return;
    const onRail = distance => rail.getPointAtLength(Math.max(0, Math.min(routeLength, distance)));
    const cars = [];
    let front = (seconds * 20.5 + 1020) % (routeLength + 410);
    for (const name of ['engine', 'coach', 'coach', 'coach']) {
      const frame = frames[name];
      const near = onRail(front);
      const scale = Math.max(0.55, Math.min(1.04, 0.55 + (near.y - 772) * 0.0026));
      const length = frame[2] * scale;
      const middle = front - length / 2;
      if (middle >= 0 && middle <= routeLength) {
        const p = onRail(middle);
        const rear = onRail(middle - Math.min(23, length * 0.25));
        const nose = onRail(middle + Math.min(23, length * 0.25));
        const span = Math.hypot(rear.x - nose.x, rear.y - nose.y) || 1;
        const tangentX = (rear.x - nose.x) / span;
        cars.push({
          name, frame, x: p.x, y: p.y, scale,
          sx: Math.sign(tangentX || 1) * Math.max(0.17, Math.abs(tangentX)) * scale,
          sy: (rear.y - nose.y) / span * 0.80 * scale,
          alpha: Math.min(1, middle / 45, (routeLength - middle) / 75)
        });
      }
      front -= length + 1;
    }
    cars.sort((a, b) => a.y - b.y);
    for (const car of cars) {
      ctx.save();
      ctx.globalAlpha = car.alpha;
      ctx.translate(car.x, car.y);
      ctx.transform(car.sx, car.sy, 0, car.scale, 0, 0);
      const originX = -car.frame[2] / 2;
      const originY = -car.frame[3] + 5;
      sprite(ctx, sheet, car.name, originX, originY);
      if (car.name === 'engine') {
        for (let i = 0; i < 3; i++) {
          const age = (seconds * 0.48 + i / 3) % 1;
          ctx.globalAlpha = car.alpha * (1 - age) * 0.45;
          ellipse(ctx, originX + 55 + age * 22, originY + 7 - age * 30,
            2.2 + age * 6, 2 + age * 5, '#fff8eb');
        }
      }
      ctx.restore();
    }
  }

  const flowerBeds = [[485, 677], [840, 407], [873, 713], [1307, 752], [151, 502], [573, 628]];
  function flowers(ctx, seconds) {
    for (const [i, [x, y]] of flowerBeds.entries()) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(seconds * 0.75 + i * 1.7) * 0.07);
      for (let j = 0; j < 3; j++) {
        const fx = (j - 1) * 5;
        const fy = j === 1 ? -13 : -8;
        line(ctx, 0, 0, fx, fy, '#779366', 1.45);
        ellipse(ctx, fx * 0.55 + 1, fy * 0.55, 2.5, 1.2, '#85a570');
        for (let p = 0; p < 5; p++) {
          const a = p * circle / 5;
          ellipse(ctx, fx + Math.cos(a) * 2.1, fy + Math.sin(a) * 2.1, 1.8, 1.6,
            i % 2 ? '#f7b9bb' : '#fff2de');
        }
        ellipse(ctx, fx, fy, 1.25, 1.2, '#edbf69');
      }
      ctx.restore();
    }
  }

  const balloonGroups = [[409, 324, 0.88], [1254, 419, 0.69]];
  function balloons(ctx, seconds) {
    for (const [i, [x, y, scale]] of balloonGroups.entries()) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      for (let j = 0; j < 2; j++) {
        const drift = Math.sin(seconds * 0.52 + i * 2 + j * 0.7);
        const bx = (j ? 7 : -6) + drift * 3.2;
        const by = (j ? -31 : -40) + Math.sin(seconds * 0.65 + j) * 2.1;
        ctx.beginPath();
        ctx.moveTo(-0.5, 0);
        ctx.bezierCurveTo(1, -10, bx + 4, -14, bx, by + 9);
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#927c66';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx, by + 10);
        ctx.bezierCurveTo(bx - 6.5, by + 7, bx - 11, by - 2, bx - 7, by - 8);
        ctx.bezierCurveTo(bx - 2, by - 15, bx + 8.5, by - 11, bx + 8, by - 3);
        ctx.bezierCurveTo(bx + 8, by + 4, bx + 4, by + 8, bx, by + 10);
        ctx.fillStyle = j ? '#b5d9e8' : '#eba8a7';
        ctx.strokeStyle = j ? '#829eac' : '#c48784';
        ctx.fill();
        ctx.stroke();
        ellipse(ctx, bx - 3.6, by - 5, 1.4, 2.4, '#fff3df');
      }
      ctx.restore();
    }
  }

  function sky(ctx, seconds) {
    for (let i = 0; i < 2; i++) {
      const x = ((seconds * (i ? 1.9 : 2.7) + (i ? 1210 : 379)) % (width + 160)) - 80;
      const y = i ? 34 : 18;
      ctx.save();
      ctx.globalAlpha = 0.63;
      ctx.beginPath();
      ctx.moveTo(x - 29, y + 4);
      ctx.bezierCurveTo(x - 34, y - 4, x - 24, y - 10, x - 17, y - 8);
      ctx.bezierCurveTo(x - 16, y - 23, x + 6, y - 25, x + 11, y - 11);
      ctx.bezierCurveTo(x + 19, y - 15, x + 29, y - 9, x + 29, y - 3);
      ctx.bezierCurveTo(x + 42, y - 2, x + 36, y + 7, x + 26, y + 7);
      ctx.bezierCurveTo(x + 10, y + 10, x - 18, y + 10, x - 29, y + 4);
      ctx.fillStyle = '#fff9e6';
      ctx.fill();
      ctx.restore();
    }
  }

  const cherryTrees = [[24, 271], [494, 126], [1437, 64], [52, 483], [1464, 545]];
  const sparkles = [[1021, 275], [738, 91], [340, 183], [1104, 753], [1254, 142], [529, 772]];
  function driftingPetals(ctx, seconds) {
    for (let i = 0; i < 10; i++) {
      const [x, y] = cherryTrees[i % cherryTrees.length];
      const age = (seconds / (7 + i % 3) + i * 0.61803) % 1;
      ctx.save();
      ctx.globalAlpha = Math.sin(age * Math.PI) * 0.74;
      ctx.translate(x + Math.sin(age * 7 + i) * 9 + age * 44, y + age * 76);
      ctx.rotate(age * 5 + i);
      ctx.beginPath();
      ctx.moveTo(0, -3.6);
      ctx.bezierCurveTo(4, -3.1, 4.4, 0, 0, 4);
      ctx.bezierCurveTo(-2, 2.8, -3.6, -1, -1, -3.5);
      ctx.fillStyle = i % 2 ? '#f3b8bd' : '#fbd0cb';
      ctx.fill();
      ctx.restore();
    }
  }

  function glints(ctx, seconds, night) {
    for (const [i, [x, y]] of sparkles.entries()) {
      const pulse = Math.max(0, Math.sin(seconds * (0.64 + i * 0.03) + i * 2.3));
      const radius = Math.pow(pulse, 5) * (night ? 6 : 4.5);
      if (radius < 0.8) continue;
      ctx.save();
      ctx.globalAlpha = night ? 0.76 : 0.61;
      ctx.fillStyle = '#fff3c8';
      ctx.beginPath();
      ctx.moveTo(x, y - radius);
      ctx.quadraticCurveTo(x, y, x + radius * 0.74, y);
      ctx.quadraticCurveTo(x, y, x, y + radius);
      ctx.quadraticCurveTo(x, y, x - radius * 0.74, y);
      ctx.quadraticCurveTo(x, y, x, y - radius);
      ctx.fill();
      ctx.restore();
    }
  }

  const lamps = [
    [1206, 268, 22], [478, 313, 19], [888, 472, 21], [154, 586, 20],
    [1354, 548, 15], [1298, 675, 16], [1292, 833, 23], [651, 555, 12],
    [390, 535, 10], [1181, 526, 13], [962, 578, 16], [1210, 668, 12]
  ];
  const lampArt = lamps.map(([x, y, r]) =>
    '<circle fill="url(#lamp)" cx="'+x+'" cy="'+y+'" r="'+r+'"/>' +
    '<ellipse fill="#fff2bd" opacity=".88" cx="'+x+'" cy="'+y+'" rx="2.1" ry="2.9"/>').join('');
  const layers = document.createElement('template');
  layers.innerHTML = '<style>' +
    ':host{position:absolute;inset:0;display:block;pointer-events:none;overflow:hidden;isolation:isolate}' +
    '.patch,canvas,.wash,svg{position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none}' +
    '.patch,canvas{visibility:hidden}:host([data-live]) .patch,:host([data-live]) canvas{visibility:visible}' +
    '.wash{background:transparent;transition:background-color .9s ease}' +
    ':host([phase="morning"]) .wash{background:rgba(255,237,199,.065)}' +
    ':host([phase="sunset"]) .wash{background:rgba(225,136,121,.19)}' +
    ':host([phase="night"]) .wash,:host([phase="nighttime"]) .wash{background:rgba(37,49,91,.39)}' +
    'svg{opacity:0;transition:opacity .8s ease}:host([phase="sunset"]) svg{opacity:.32}' +
    ':host([phase="night"]) svg,:host([phase="nighttime"]) svg{opacity:.95}' +
    '.glow{transform-box:fill-box;transform-origin:center;animation:lamplight 6s ease-in-out infinite alternate}' +
    '@keyframes lamplight{from{opacity:.88}to{opacity:1}}' +
    ':host([paused]) .glow{animation:none}' +
    '@media(prefers-reduced-motion:reduce){.glow{animation:none}.wash,svg{transition:none}}' +
    '</style><img class="patch" alt=""><canvas aria-hidden="true"></canvas><div class="wash"></div>' +
    '<svg aria-hidden="true" viewBox="0 0 1536 1024" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
    '<defs><radialGradient id="lamp"><stop offset="0" stop-color="#fff4b9" stop-opacity=".96"/>' +
    '<stop offset=".24" stop-color="#ffdb91" stop-opacity=".76"/><stop offset="1" stop-color="#fadc8d" stop-opacity="0"/></radialGradient></defs>' +
    '<g class="glow">'+lampArt+'</g></svg>';

  class MallangScenery extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({mode: 'open'}).append(layers.content.cloneNode(true));
      this.canvas = this.shadowRoot.querySelector('canvas');
      this.patch = this.shadowRoot.querySelector('.patch');
      this.ctx = this.canvas.getContext('2d');
      this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.visible = true;
      this.seconds = 0;
      this.frame = 0;
      this.lastTime = null;
      this.sync = this.sync.bind(this);
      this.paint = this.paint.bind(this);
      this.size = this.size.bind(this);
    }

    connectedCallback() {
      this.setAttribute('aria-hidden', 'true');
      if (!this.ctx) return;
      this.size();
      if ('ResizeObserver' in window) {
        this.resizer = new ResizeObserver(this.size);
        this.resizer.observe(this);
      } else {
        window.addEventListener('resize', this.size);
      }
      if ('IntersectionObserver' in window) {
        this.visibility = new IntersectionObserver(entries => {
          this.visible = entries[0].isIntersecting;
          this.sync();
        });
        this.visibility.observe(this);
      }
      document.addEventListener('visibilitychange', this.sync);
      if (this.motion.addEventListener) this.motion.addEventListener('change', this.sync);
      else this.motion.addListener(this.sync);
      loadArtwork().then(([sheet, plate]) => {
        this.sheet = sheet;
        this.patch.src = plate.src;
        this.sync();
      }).catch(() => { /* The original painted map includes all three rides. */ });
    }

    disconnectedCallback() {
      this.resizer?.disconnect();
      this.visibility?.disconnect();
      window.removeEventListener('resize', this.size);
      document.removeEventListener('visibilitychange', this.sync);
      if (this.motion.removeEventListener) this.motion.removeEventListener('change', this.sync);
      else this.motion.removeListener(this.sync);
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.lastTime = null;
      this.removeAttribute('data-live');
    }

    size() {
      const next = Math.min(1920, Math.max(384, Math.round((this.clientWidth || width) * Math.min(2, window.devicePixelRatio || 1))));
      if (next !== this.canvas.width) {
        this.canvas.width = next;
        this.canvas.height = Math.round(next * height / width);
        if (this.sheet) this.draw();
      }
    }

    sync() {
      const live = Boolean(this.sheet && this.isConnected && !this.motion.matches && !this.hasAttribute('paused'));
      this.toggleAttribute('data-live', live);
      const running = live && this.visible && !document.hidden;
      if (running && !this.frame) {
        this.lastTime = null;
        this.frame = requestAnimationFrame(this.paint);
      } else if (!running) {
        cancelAnimationFrame(this.frame);
        this.frame = 0;
        this.lastTime = null;
      }
    }

    paint(now) {
      if (this.lastTime === null || now - this.lastTime >= 50) {
        if (this.lastTime !== null) this.seconds += Math.min(130, now - this.lastTime) / 1000;
        this.lastTime = now;
        this.draw();
      }
      this.frame = requestAnimationFrame(this.paint);
    }

    draw() {
      const ctx = this.ctx;
      ctx.setTransform(this.canvas.width / width, 0, 0, this.canvas.height / height, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      wheel(ctx, this.sheet, this.seconds);
      carousel(ctx, this.sheet, this.seconds);
      train(ctx, this.sheet, this.seconds);
      flowers(ctx, this.seconds);
      balloons(ctx, this.seconds);
      driftingPetals(ctx, this.seconds);
      const night = ['night', 'nighttime'].includes(this.getAttribute('phase'));
      if (!night) sky(ctx, this.seconds);
      glints(ctx, this.seconds, night);
    }
  }
  customElements.define('mallang-scenery', MallangScenery);
})();
