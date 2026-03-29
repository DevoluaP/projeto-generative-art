const canvas = document.getElementById("artCanvas");
const ctx = canvas.getContext("2d");
let algo = "flow",
  pal = 0,
  animating = true,
  animId,
  bgColor = "#06060a",
  trailAlpha = 0.05;

let seed = Math.random() * 1000, frame = 0;

const palettes = [
  {
    name: "Neon",
    colors: ["#ff00ff", "#00ffff", "#ffff00", "#ff0080", "#8000ff"],
  },
  {
    name: "Fire",
    colors: ["#ff4400", "#ff8800", "#ffdd00", "#ff2200", "#cc2200"],
  },
  {
    name: "Ocean",
    colors: ["#004466", "#006688", "#0099bb", "#00ccee", "#88ddff"],
  },
  {
    name: "Forest",
    colors: ["#004400", "#228822", "#44aa44", "#88cc44", "#ccee66"],
  },
  {
    name: "Sunset",
    colors: ["#ff6644", "#ff9933", "#ffcc44", "#cc4477", "#884488"],
  },
  {
    name: "Mono",
    colors: ["#ffffff", "#cccccc", "#888888", "#444444", "#222222"],
  },
  {
    name: "Acid",
    colors: ["#00ff00", "#aaff00", "#ffff00", "#00ffaa", "#00aaff"],
  },
  {
    name: "Rose",
    colors: ["#ff1177", "#ff5599", "#ff99bb", "#cc0055", "#880033"],
  },
];

const cpEl = document.getElementById("colorPresets");
palettes.forEach((p, i) => {
  const div = document.createElement("div");
  div.className = "color-preset" + (i === 0 ? " active" : "");
  div.style.background = `linear-gradient(135deg,${p.colors[0]},${p.colors[2]})`;
  div.title = p.name;
  div.onclick = () => {
    document
      .querySelectorAll(".color-preset")
      .forEach((c) => c.classList.remove("active"));

    div.classList.add("active");
    pal = i;
    regenerate();
  };

  cpEl.appendChild(div);
});

function resize() {
  canvas.width = canvas.parentElement.offsetWidth;
  canvas.height = canvas.parentElement.offsetHeight;
}

resize();
window.addEventListener("resize", () => {
  resize();
  regenerate();
});

function getP(id) {
  return parseInt(document.getElementById(id).value);
}

function getColor(n) {
  const c = palettes[pal].colors;
  return c[Math.floor(n * c.length) % c.length];
}

function rnd() {
  seed += 0.1;
  return Math.abs(Math.sin(seed * 9301 + 49297) % 1);
}

function noiseVal(x, y, z = 0) {
  const s =
    Math.sin(x * 0.37 + z) * Math.cos(y * 0.31 + z * 0.7) +
    Math.sin((x + y) * 0.13 + z * 1.3);

  return (s + 1) / 2;
}

let particles = [];

function initFlow() {
  particles = [];
  const count = Math.floor(getP("density") * 8 + 50);
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: 0,
      vy: 0,
      age: 0,
      maxAge: 100 + Math.random() * 200,
      size: Math.random() * 1.5 + 0.3,
      hue: Math.random(),
    });
  }
}

function drawFlow() {
  const W = canvas.width, H = canvas.height;

  ctx.fillStyle = `rgba(${parseInt(bgColor.slice(1, 3), 16)},${parseInt(bgColor.slice(3, 5), 16)},${parseInt(bgColor.slice(5, 7), 16)},${trailAlpha})`;
  ctx.fillRect(0, 0, W, H);
  const scale = getP("scale") / 500 + 0.001;
  const chaos = getP("chaos") / 100;
  const speed = getP("complexity") / 20;
  frame++;

  particles.forEach((p) => {
    const angle =
      noiseVal(p.x * scale, p.y * scale, frame * 0.005 * chaos) * Math.PI * 6;

    p.vx = p.vx * 0.85 + Math.cos(angle) * speed * 0.15;
    p.vy = p.vy * 0.85 + Math.sin(angle) * speed * 0.15;
    p.x += p.vx;
    p.y += p.vy;
    p.age++;

    if (p.age > p.maxAge || p.x < 0 || p.x > W || p.y < 0 || p.y > H) {
      p.x = Math.random() * W;
      p.y = Math.random() * H;
      p.vx = 0;
      p.vy = 0;
      p.age = 0;
      p.hue = Math.random();
    }

    const col = getColor(p.hue);
    const alpha = Math.sin((p.age / p.maxAge) * Math.PI) * 0.7;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle =
      col +
      Math.floor(alpha * 255)
        .toString(16)
        .padStart(2, "0");

    ctx.fill();
  });
}

let noisePixels;
function drawNoiseLandscape() {
  const W = canvas.width, H = canvas.height;

  const t = frame * 0.005 * (getP("chaos") / 50 + 0.1);
  frame++;

  if (!noisePixels || frame % 2 === 0) {
    const imageData = ctx.createImageData(W, H);
    const data = imageData.data;
    const scale = getP("scale") / 200 + 0.005;
    const layers = Math.floor(getP("complexity") / 20) + 1;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let n = 0,
          amp = 1,
          freq = 1;

        for (let l = 0; l < layers; l++) {
          n += noiseVal(x * scale * freq, y * scale * freq, t * freq) * amp;
          amp *= 0.5;
          freq *= 2;
        }

        n /= 2 - Math.pow(0.5, layers);
        const idx = (y * W + x) * 4;
        
        const col =
          palettes[pal].colors[
            Math.floor(n * palettes[pal].colors.length) %
              palettes[pal].colors.length
          ];

        const r = parseInt(col.slice(1, 3), 16),
          g = parseInt(col.slice(3, 5), 16),
          b = parseInt(col.slice(5, 7), 16);

        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 200;
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }
}

function drawLSystem() {
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  const W = canvas.width, H = canvas.height;

  const depth = Math.floor(getP("complexity") / 15) + 3;
  const angle = (getP("scale") / 100) * 30 + 15;
  let str = "F";
  
  for (let i = 0; i < depth; i++)
    str = str
      .split("")
      .map((c) => (c === "F" ? "FF-[-F+F+F]+[+F-F-F]" : c))
      .join("");

  const count = Math.floor(getP("density") / 20) + 1;

  for (let t = 0; t < count; t++) {
    ctx.save();
    ctx.translate(W / 2 + (rnd() - 0.5) * W * 0.4, H);
    ctx.rotate((rnd() - 0.5) * 0.4);
    const baseLen = getP("scale") * 0.6 + 5;
    let len = baseLen / Math.pow(1.5, depth);
    const stack = [];
    let ai = 0;
    const cols = palettes[pal].colors;

    str.split("").forEach((c) => {
      if (c === "F") {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -len);
        ctx.strokeStyle = cols[ai % cols.length] + "aa";
        ctx.lineWidth = Math.max(0.3, len * 0.06);
        ctx.stroke();
        ctx.translate(0, -len);
      } else if (c === "+") {
        ctx.rotate((angle * Math.PI) / 180);
        ai++;
      } else if (c === "-") {
        ctx.rotate((-angle * Math.PI) / 180);
      } else if (c === "[")
        stack.push({
          x: ctx.getTransform().e,
          y: ctx.getTransform().f,
          a: ctx.getTransform().b,
          ai,
        });
      else if (c === "]" && stack.length) {
        const s = stack.pop();
        ctx.setTransform(
          ctx.getTransform().a,
          s.a,
          ctx.getTransform().c,
          ctx.getTransform().d,
          s.x,
          s.y,
        );

        ai = s.ai;
      }
    });

    ctx.restore();
  }
}

let voronoiPoints;
function initVoronoi() {
  const n = Math.floor(getP("density") / 5) + 8;

  voronoiPoints = Array.from({ length: n }, (_, i) => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    col: palettes[pal].colors[i % palettes[pal].colors.length],
  }));
}

function drawVoronoi() {
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const W = canvas.width,
    H = canvas.height;

  const step = Math.max(2, Math.floor(5 - getP("complexity") / 25));
  const chaos = getP("chaos") / 200;
  frame++;
  
  voronoiPoints.forEach((p) => {
    p.x += (Math.random() - 0.5) * chaos * 10;
    p.y += (Math.random() - 0.5) * chaos * 10;
    p.x = Math.max(0, Math.min(W, p.x));
    p.y = Math.max(0, Math.min(H, p.y));
  });

  const imageData = ctx.createImageData(W, H);
  const data = imageData.data;
  
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      let minD = Infinity,
        closest = voronoiPoints[0];

      voronoiPoints.forEach((p) => {
        const d = (x - p.x) ** 2 + (y - p.y) ** 2;
        if (d < minD) {
          minD = d;
          closest = p;
        }
      });

      const r = parseInt(closest.col.slice(1, 3), 16),
        g = parseInt(closest.col.slice(3, 5), 16),
        b = parseInt(closest.col.slice(5, 7), 16);
      
      for (let dy = 0; dy < step && y + dy < H; dy++)
        for (let dx = 0; dx < step && x + dx < W; dx++) {
          const idx = ((y + dy) * W + (x + dx)) * 4;
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 220;
        }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  ctx.strokeStyle = bgColor + "88";
  ctx.lineWidth = 1;

  voronoiPoints.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.strokeStyle = bgColor;
    ctx.stroke();
  });
}

function drawSpiral() {
  ctx.fillStyle = `rgba(${parseInt(bgColor.slice(1, 3), 16)},${parseInt(bgColor.slice(3, 5), 16)},${parseInt(bgColor.slice(5, 7), 16)},0.1)`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const W = canvas.width, H = canvas.height;
  const n = getP("density") * 8 + 100;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const baseR = Math.min(W, H) * 0.42;
  const size = getP("scale") / 80;
  frame++;

  for (let i = 0; i < n; i++) {
    const t = (i + (frame * getP("chaos")) / 1000) / n;
    const angle = i * golden + (frame * 0.01 * getP("chaos")) / 50;
    const r = Math.sqrt(t) * baseR;
    const x = W / 2 + Math.cos(angle) * r;
    const y = H / 2 + Math.sin(angle) * r;
    const hue = t + frame * 0.001;
    const col = getColor(hue % 1);
    ctx.beginPath();
    ctx.arc(x, y, Math.sqrt(t) * size * 4 + 0.5, 0, Math.PI * 2);
    ctx.fillStyle = col + "cc";
    ctx.fill();
  }
}

function drawMandelbrot() {
  const W = canvas.width, H = canvas.height;
  const imageData = ctx.createImageData(W, H);
  const data = imageData.data;
  const maxIter = Math.floor(getP("complexity") * 2) + 20;
  const zoom = getP("scale") / 10 + 0.1;
  const cx = -0.5, cy = 0;
  const step = Math.max(1, Math.floor(3 - getP("density") / 40));
  
  for (let py = 0; py < H; py += step) {
    for (let px = 0; px < W; px += step) {
      const x0 = ((px / W - 0.5) * 3.5) / zoom + cx;
      const y0 = ((py / H - 0.5) * 2) / zoom + cy;
      
      let x = 0,
        y = 0,
        iter = 0;

      while (x * x + y * y <= 4 && iter < maxIter) {
        const xt = x * x - y * y + x0;
        y = 2 * x * y + y0;
        x = xt;
        iter++;
      }

      const t = iter / maxIter;

      const col =
        palettes[pal].colors[
          Math.floor(t * palettes[pal].colors.length) %
            palettes[pal].colors.length
        ];

      const r = parseInt(col.slice(1, 3), 16),
        g = parseInt(col.slice(3, 5), 16),
        b = parseInt(col.slice(5, 7), 16);

      const alpha = iter === maxIter ? 255 : Math.floor(t * 220);
      for (let dy = 0; dy < step && py + dy < H; dy++)
        for (let dx = 0; dx < step && px + dx < W; dx++) {
          const idx = ((py + dy) * W + (px + dx)) * 4;
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = alpha;
        }
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

let rdA, rdB, nextA, nextB;
function initRD() {
  const W = canvas.width,
    H = canvas.height;

  rdA = new Float32Array(W * H).fill(1);
  rdB = new Float32Array(W * H).fill(0);
  nextA = new Float32Array(W * H);
  nextB = new Float32Array(W * H);
  
  for (let i = 0; i < 20; i++) {
    const x = Math.floor(Math.random() * W),
      y = Math.floor(Math.random() * H);

    for (let dy = -5; dy <= 5; dy++)
      for (let dx = -5; dx <= 5; dx++) {
        const idx = ((y + dy + H) % H) * W + ((x + dx + W) % W);
        rdB[idx] = 1;
      }
  }
}

function drawRD() {
  const W = canvas.width,
    H = canvas.height;

  const dA = 1.0,
    dB = getP("scale") / 200 + 0.3;

  const f = getP("complexity") / 2000 + 0.035,
    k = getP("density") / 2000 + 0.06;

  const steps = 3;

  for (let s = 0; s < steps; s++) {
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;

        const lapA =
          rdA[i - 1] +
          rdA[i + 1] +
          rdA[(y - 1) * W + x] +
          rdA[(y + 1) * W + x] -
          4 * rdA[i];

        const lapB =
          rdB[i - 1] +
          rdB[i + 1] +
          rdB[(y - 1) * W + x] +
          rdB[(y + 1) * W + x] -
          4 * rdB[i];

        const a = rdA[i],
          b = rdB[i],
          ab2 = a * b * b;

        nextA[i] = Math.max(0, Math.min(1, a + dA * lapA - ab2 + f * (1 - a)));
        nextB[i] = Math.max(0, Math.min(1, b + dB * lapB + ab2 - (k + f) * b));
      }
    }
    [rdA, nextA] = [nextA, rdA];
    [rdB, nextB] = [nextB, rdB];
  }

  const imageData = ctx.createImageData(W, H);
  const data = imageData.data;
  const cols = palettes[pal].colors;

  for (let i = 0; i < W * H; i++) {
    const t = Math.max(0, Math.min(1, rdA[i] - rdB[i]));
    const col = cols[Math.floor(t * (cols.length - 1))];
    const r = parseInt(col.slice(1, 3), 16),
      g = parseInt(col.slice(3, 5), 16),
      b = parseInt(col.slice(5, 7), 16);

    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
}

let lx = 0.1,
  ly = 0,
  lz = 0,
  lorenzPts = [];

function initLorenz() {
  lx = Math.random() * 2 - 1;
  ly = Math.random() * 2 - 1;
  lz = Math.random() * 20;
  lorenzPts = [];
}

function drawAttractors() {
  const W = canvas.width,
    H = canvas.height;

  ctx.fillStyle = `rgba(${parseInt(bgColor.slice(1, 3), 16)},${parseInt(bgColor.slice(3, 5), 16)},${parseInt(bgColor.slice(5, 7), 16)},${trailAlpha})`;

  ctx.fillRect(0, 0, W, H);
  const sigma = 10,
    rho = 28 + getP("chaos") * 0.3,
    beta = 8 / 3;

  const dt = 0.003,
    steps = getP("complexity") * 2 + 20;

  const scale = Math.min(W, H) / (60 + getP("scale") / 3);
  frame++;
  const cols = palettes[pal].colors;

  for (let i = 0; i < steps; i++) {
    const dx = sigma * (ly - lx),
      dy = lx * (rho - lz) - ly,
      dz = lx * ly - beta * lz;

    lx += dx * dt;
    ly += dy * dt;
    lz += dz * dt;
    lorenzPts.push({ x: lx, y: lz, c: cols[lorenzPts.length % cols.length] });

    if (lorenzPts.length > 8000) lorenzPts.shift();
  }

  lorenzPts.forEach((p, i) => {
    const x = W / 2 + p.x * scale,
      y = H / 2 - p.y * scale + H * 0.2;

    const alpha = i / lorenzPts.length;
    ctx.beginPath();
    ctx.arc(x, y, 0.8, 0, Math.PI * 2);
    ctx.fillStyle =
      p.c +
      Math.floor(alpha * 200)
        .toString(16)
        .padStart(2, "0");

    ctx.fill();
  });
}

const algos = {
  flow: { init: initFlow, draw: drawFlow },
  noise: { init: () => (frame = 0), draw: drawNoiseLandscape },
  lsystem: { init: () => {}, draw: drawLSystem, static: true },
  voronoi: { init: initVoronoi, draw: drawVoronoi },
  spiral: { init: () => (frame = 0), draw: drawSpiral },
  mandelbrot: { init: () => {}, draw: drawMandelbrot, static: true },
  reaction: { init: initRD, draw: drawRD },
  attractors: { init: initLorenz, draw: drawAttractors },
};

function setAlgo(el, a) {
  algo = a;
  document
    .querySelectorAll(".algo-tab")
    .forEach((t) => t.classList.remove("active"));

  el.classList.add("active");
  regenerate();
}

function regenerate() {
  cancelAnimationFrame(animId);
  animating = true;
  frame = 0;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const a = algos[algo];
  
  if (a.init) a.init();
  
  if (a.static) {
    a.draw();
    animating = false;
  } else loop();
}

function loop() {
  const a = algos[algo];
  if (!a) return;
  a.draw();
  
  if (animating) animId = requestAnimationFrame(loop);
}

function toggleAnim() {
  animating = !animating;
  if (animating) loop();
}

function clearCanvas() {
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function updateBg(v) {
  const h = parseInt(v).toString(16).padStart(2, "0");
  bgColor = "#" + h + h + h;
  document.getElementById("cv-bg").textContent =
    v < 60 ? "Dark" : v < 180 ? "Mid" : "Light";
}

function randomize() {
  document.getElementById("complexity").value = Math.floor(Math.random() * 100);
  document.getElementById("scale").value = Math.floor(Math.random() * 100);
  document.getElementById("density").value = Math.floor(Math.random() * 100);
  document.getElementById("chaos").value = Math.floor(Math.random() * 80);
  pal = Math.floor(Math.random() * palettes.length);
  
  document
    .querySelectorAll(".color-preset")
    .forEach((c, i) => c.classList.toggle("active", i === pal));

  ["complexity", "scale", "density", "chaos"].forEach((id) => {
    document.getElementById("cv-" + id).textContent =
      document.getElementById(id).value;
  });

  regenerate();
}

function downloadCanvas() {
  const a = document.createElement("a");
  a.download = "generative-art.png";
  a.href = canvas.toDataURL();
  a.click();
}

canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left,
    y = e.clientY - rect.top;

  if (algo === "voronoi") {
    voronoiPoints.push({
      x,
      y,
      col: palettes[pal].colors[
        Math.floor(Math.random() * palettes[pal].colors.length)
      ],
    });
  } else if (algo === "reaction") {
    const W = canvas.width;
    for (let dy = -8; dy <= 8; dy++)
      for (let dx = -8; dx <= 8; dx++) {
        const idx = Math.floor(y + dy) * W + Math.floor(x + dx);
        if (rdB && idx >= 0 && idx < rdB.length) rdB[idx] = 1;
      }
  } else if (algo === "flow") {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4,
      age: 0,
      maxAge: 200 + Math.random() * 300,
      size: Math.random() * 2 + 0.5,
      hue: Math.random(),
    });
  }
});

regenerate();
