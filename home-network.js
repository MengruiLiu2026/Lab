const canvas = document.querySelector('.hero-network');
const ctx = canvas.getContext('2d');
const motionButton = document.querySelector('.hero-motion');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (ctx) {
  // Set the hue between about 170 (teal) and 195 (cyan).
  const defaults = { density: 127, distance: 157, hue: 183, rotation: 0, flare: 'gold' };
  const params = new URLSearchParams(window.location.search);
  function numberSetting(key, minimum, maximum) {
    const value = params.get(key);
    if (value === null || !value.trim() || !Number.isFinite(Number(value))) return defaults[key];
    return Math.min(maximum, Math.max(minimum, Math.round(Number(value))));
  }
  const density = numberSetting('density', 30, 180);
  const distance = numberSetting('distance', 35, 180);
  const hue = numberSetting('hue', 165, 200);
  const rotation = numberSetting('rotation', -180, 180);
  const requestedFlare = params.get('flare');
  const flare = requestedFlare === 'gold' || requestedFlare === 'red' ? requestedFlare : defaults.flare;
  const points = Array.from({ length: density }, (_, index) => ({
    x: Math.random(),
    y: Math.random(),
    depth: (index % 3) / 2,
    phase: Math.random() * Math.PI * 2,
  }));

  function flareColors() {
    return flare === 'gold'
      ? ['255 247 210', '255 198 74', '255 146 26']
      : ['255 235 219', '255 100 94', '255 45 75'];
  }
  const keyNodes = new Map([[8, 1.2], [17, 3.9], [26, 6.5]]);

  const goldFlareTimes = [1.2, 3.9, 6.5];
  let activeGoldEvent = -1;
  let activeGoldNode = -1;

  let width = 0;
  let height = 0;
  let frame = 0;
  let elapsed = 0;
  let previous = 0;
  let paused = reducedMotion.matches;

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const time = elapsed / 1000;
    const [core, halo, edge] = flareColors();
    const animatedHue = hue - 14 * Math.cos(time * Math.PI / 3);
    const reach = distance * Math.min(1, width / 700);
    const radians = rotation * Math.PI / 180;
    const cosine = Math.cos(radians);
    const sine = Math.sin(radians);
    const planeWidth = width * Math.abs(cosine) + height * Math.abs(sine);
    const planeHeight = width * Math.abs(sine) + height * Math.abs(cosine);
    const projected = points.map(({ x, y, depth, phase }) => {
      const horizontal = (x - .5) * planeWidth + Math.sin(time * .23 + phase) * (8 + depth * 38);
      const vertical = (y - .5) * planeHeight + Math.cos(time * .18 + phase) * (4 + depth * 19);
      return {
        x: width / 2 + horizontal * cosine - vertical * sine,
        y: height / 2 + horizontal * sine + vertical * cosine,
        depth,
      };
    });

    let goldPhase = -1;
    if (flare === 'gold' && time >= goldFlareTimes[0]) {
      const cycle = Math.floor(time / 9);
      const slot = goldFlareTimes.findIndex(start => time % 9 >= start && time % 9 < start + 1.5);
      if (slot !== -1) {
        goldPhase = time % 9 - goldFlareTimes[slot];
        const event = cycle * goldFlareTimes.length + slot;
        if (event !== activeGoldEvent) {
          const visible = projected.map((point, index) => ({ ...point, index }))
            .filter(({ x, y }) => x > width * .08 && x < width * .92 && y > height * .12 && y < height * .88);
          const central = visible.filter(({ x }) => Math.abs(x - width / 2) < width * .2);
          const candidates = slot < 2 && central.length ? central : visible;
          const fresh = candidates.filter(({ index }) => index !== activeGoldNode);
          const pool = fresh.length ? fresh : candidates;
          activeGoldNode = pool[Math.floor(Math.random() * pool.length)]?.index ?? -1;
          activeGoldEvent = event;
        }
      }
    }

    for (const [i, a] of projected.entries()) {
      for (let j = i + 1; j < projected.length; j++) {
        const b = projected[j];
        if (a.depth !== b.depth || Math.abs(a.x - b.x) > reach) continue;
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance >= reach) continue;
        const alpha = (.12 + a.depth * .42) * (1 - distance / reach);
        ctx.strokeStyle = `hsl(${animatedHue} 85% 65% / ${alpha})`;
        ctx.lineWidth = .55 + a.depth * .55;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      const radius = .9 + a.depth * 2;
      if (a.depth > 0) {
        const glow = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, radius * 5);
        glow.addColorStop(0, `hsl(${animatedHue} 100% 62% / ${a.depth * .32})`);
        glow.addColorStop(1, `hsl(${animatedHue} 100% 55% / 0)`);
        ctx.fillStyle = glow;
        ctx.fillRect(a.x - radius * 5, a.y - radius * 5, radius * 10, radius * 10);
      }
      ctx.fillStyle = `hsl(${animatedHue} 90% ${49 + a.depth * 37}% / ${.24 + a.depth * .72})`;
      ctx.beginPath();
      ctx.arc(a.x, a.y, radius, 0, Math.PI * 2);
      ctx.fill();

      const keyTime = keyNodes.get(i);
      const phase = flare === 'gold'
        ? (i === activeGoldNode ? goldPhase : -1)
        : (keyTime === undefined ? -1 : (time - keyTime + 9) % 9);
      const duration = flare === 'gold' ? 1.5 : .8;
      if (phase >= 0 && phase < duration) {
        const strength = Math.sin(phase / duration * Math.PI) ** 2;
        const spread = 10 + 9 * strength;
        const flare = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, spread);
        flare.addColorStop(0, `rgb(${core} / ${strength})`);
        flare.addColorStop(.18, `rgb(${halo} / ${strength * .92})`);
        flare.addColorStop(1, `rgb(${edge} / 0)`);
        ctx.fillStyle = flare;
        ctx.fillRect(a.x - spread, a.y - spread, spread * 2, spread * 2);
      }
    }
  }

  function tick(now) {
    if (previous) elapsed += Math.min(now - previous, 48);
    previous = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function updatePlayback() {
    cancelAnimationFrame(frame);
    previous = 0;
    motionButton.textContent = paused ? 'Play animation' : 'Pause animation';
    if (!paused && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const density = Math.min(window.devicePixelRatio || 1, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    draw();
  }

  motionButton.hidden = false;
  motionButton.addEventListener('click', () => {
    paused = !paused;
    updatePlayback();
  });
  reducedMotion.addEventListener('change', () => {
    paused = reducedMotion.matches;
    updatePlayback();
  });
  document.addEventListener('visibilitychange', updatePlayback);
  new ResizeObserver(resize).observe(canvas);
  resize();
  updatePlayback();
}
