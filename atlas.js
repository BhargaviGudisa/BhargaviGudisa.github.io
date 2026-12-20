// Project three point sets through one camera so switching views preserves each point.
(() => {
  const scene = document.querySelector(".atlas"),
    canvas = scene.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const controls = [...scene.querySelectorAll("[data-view]")];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const toggle = scene.querySelector(".motion");
  const tau = 2 * Math.PI,
    N = 6400;
  let paused = motion.matches,
    visible = false,
    frame = 0,
    last = 0,
    time = 0,
    mode = 0,
    blend = 1;
  let dx = 0,
    dy = 0,
    ax = 0,
    ay = 0;
  const points = Array.from({ length: N }, (_, i) => {
    const h = 1 - (2 * (i + 0.5)) / N,
      r = Math.sqrt(1 - h * h),
      a = i * 2.39996323;
    const u = (i % 80) / 79 - 0.5,
      v = Math.floor(i / 80) / 79 - 0.5;
    const level = i % 4;
    return {
      sphere: [r * Math.cos(a), h, r * Math.sin(a)],
      layer: [
        ((Math.floor(i / 4) % 40) / 39 - 0.5) * 1.64,
        (level - 1.5) * 0.4,
        (Math.floor(i / 160) / 39 - 0.5) * 1.64,
      ],
      u,
      v,
      from: [0, 0, 0],
      now: [r * Math.cos(a), h, r * Math.sin(a)],
    };
  });
  function draw() {
    const dark = document.documentElement.dataset.theme === "dark";
    const size = canvas.width;
    ctx.setTransform(size / 600, 0, 0, size / 600, size / 2, size / 2);
    ctx.clearRect(-300, -300, 600, 600);
    const angle =
      0.66 + ax + (mode === 0 ? time * 0.17 : 0.25 * Math.sin(time * 0.35));
    const tilt = -0.38 + ay;
    const ca = Math.cos(angle),
      sa = Math.sin(angle),
      ct = Math.cos(tilt),
      st = Math.sin(tilt);
    function project(x, y, z) {
      const a = x * ca + z * sa,
        b = z * ca - x * sa;
      const depth = y * st + b * ct,
        k = 176 / (1 - depth * 0.105);
      return [a * k, (y * ct - b * st) * k, depth];
    }
    const ease = blend * blend * (3 - 2 * blend);
    const palette = dark
      ? ["#1744bc", "#2360e8", "#367aff", "#639aff", "#c6ddff"]
      : ["#5236b5", "#4c46c3", "#166fd1", "#007d91", "#006867"];
    const groups = Array.from({ length: 20 }, () => []);
    for (const p of points) {
      const { u, v } = p;
      const target =
        mode === 0
          ? p.sphere
          : mode === 1
            ? p.layer
            : [
                u * 2.35,
                0.3 * Math.sin(u * 10 + time * 1.35 + v * 3) +
                  0.19 * Math.cos(v * 9 - time) +
                  0.24 * u,
                v * 1.75,
              ];
      for (let j = 0; j < 3; j++)
        p.now[j] = p.from[j] * (1 - ease) + target[j] * ease;
      const [x, y, z] = project(...p.now);
      const tone = Math.max(
        0,
        Math.min(4, Math.floor(2.4 + x / 106 - y / 175 + z * 0.5)),
      );
      const depth = Math.max(0, Math.min(3, Math.floor(2 + z * 1.98)));
      groups[tone * 4 + depth].push(x, y);
    }
    groups.forEach((group, i) => {
      const depth = i % 4;
      ctx.fillStyle = palette[Math.floor(i / 4)];
      ctx.globalAlpha = [0.18, 0.34, 0.65, 0.96][depth];
      const w = [1.25, 1.55, 1.85, 2.45][depth];
      for (let j = 0; j < group.length; j += 2)
        ctx.fillRect(group[j], group[j + 1], w, w);
    });
    if (mode === 0) {
      for (let i = 0; i < 3; i++) {
        const orbit = (t) => {
          const a = t * tau + i * 2.1,
            b = [-0.37, 0.76, -1.12][i];
          const x = 249 * Math.cos(a),
            y = (54 + i * 16) * Math.sin(a);
          return [
            x * Math.cos(b) - y * Math.sin(b),
            x * Math.sin(b) + y * Math.cos(b),
          ];
        };
        ctx.strokeStyle = palette[i + 1];
        ctx.globalAlpha = 0.36 * ease;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let j = 0; j <= 200; j++) ctx.lineTo(...orbit(j / 200));
        ctx.stroke();
        const phase = time * (0.058 + i * 0.013) + i * 0.27;
        for (let j = 45; j >= 0; j--) {
          const [x, y] = orbit(phase - j * 0.002);
          ctx.globalAlpha = ease * (1 - j / 46);
          ctx.fillStyle = palette[i + 1];
          ctx.beginPath();
          ctx.arc(x, y, 1.6, 0, tau);
          ctx.fill();
        }
        const [x, y] = orbit(phase);
        ctx.globalAlpha = ease;
        ctx.shadowBlur = 18;
        ctx.shadowColor = palette[i + 1];
        ctx.fillStyle = dark ? "white" : palette[0];
        ctx.beginPath();
        ctx.arc(x, y, 4.8, 0, tau);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    ctx.globalAlpha = 1;
  }
  function loop(now) {
    frame = 0;
    if (!visible || document.hidden || paused) return;
    if (now - last >= 32) {
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      time += dt;
      ax += (dx - ax) * 0.14;
      ay += (dy - ay) * 0.14;
      blend = Math.min(1, blend + dt * 1.25);
      draw();
    }
    start();
  }
  function start() {
    if (!frame && visible && !document.hidden && !paused)
      frame = requestAnimationFrame(loop);
  }
  function sync() {
    toggle.textContent = paused ? "â–¶" : "â…¡";
    toggle.setAttribute("aria-label", paused ? "Play visual" : "Pause visual");
    if (paused) blend = 1;
    draw();
    start();
  }
  toggle.onclick = () => {
    paused = !paused;
    sync();
  };
  motion.addEventListener("change", () => {
    paused = motion.matches;
    sync();
  });
  controls.forEach(
    (button, i) =>
      (button.onclick = () => {
        if (mode === i) return;
        points.forEach((p) => (p.from = [...p.now]));
        blend = paused ? 1 : 0;
        mode = i;
        controls.forEach((b, j) =>
          b.setAttribute("aria-pressed", String(i === j)),
        );
        draw();
        start();
      }),
  );
  canvas.onpointermove = (e) => {
    const box = canvas.getBoundingClientRect();
    dx = ((e.clientX - box.left) / box.width - 0.5) * 1.25;
    dy = ((e.clientY - box.top) / box.height - 0.5) * 0.65;
  };
  canvas.onpointerleave = () => {
    dx = dy = 0;
  };
  new ResizeObserver(() => {
    canvas.width = canvas.height = Math.min(
      1400,
      Math.round(canvas.clientWidth * devicePixelRatio),
    );
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  }).observe(scene);
  new MutationObserver(draw).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  document.addEventListener("visibilitychange", start);
  sync();
})();
