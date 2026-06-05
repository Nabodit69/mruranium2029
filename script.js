/* ========================================
   MRURANIUM 2029 — SCRIPTS
   ======================================== */

/* ===== FIRE CANVAS ANIMATION ===== */
(function () {
  const canvas = document.getElementById('fire-canvas');
  const ctx = canvas.getContext('2d');
  let W, H, pixels, animId;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    pixels = new Uint8Array(W * H);
  }

  window.addEventListener('resize', resize);
  resize();

  const palette = [];
  for (let i = 0; i < 256; i++) {
    const r = Math.min(255, i * 3);
    const g = Math.min(255, Math.max(0, i * 2 - 100));
    const b = Math.max(0, i - 200);
    palette.push([r, g, b]);
  }

  function seedFire() {
    for (let x = 0; x < W; x++) {
      pixels[(H - 1) * W + x] = 220 + Math.random() * 35 | 0;
    }
    // Seed middle horizontal band for logo area
    const cy = H / 2 | 0;
    for (let x = W * 0.1 | 0; x < W * 0.9 | 0; x++) {
      pixels[cy * W + x] = Math.random() > 0.5 ? 180 + Math.random() * 60 | 0 : 0;
    }
  }

  function spreadFire(src) {
    const dst = src - W;
    if (dst < 0) return;
    const rand = Math.random() * 3 | 0;
    const val = pixels[src] - (rand & 1);
    pixels[Math.max(0, dst - rand + 1)] = val < 0 ? 0 : val;
  }

  function renderFire() {
    const img = ctx.createImageData(W, H);
    const data = img.data;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const idx = y * W + x;
        const v = pixels[idx];
        const [r, g, b] = palette[v];
        const p = idx * 4;
        data[p]     = r;
        data[p + 1] = g;
        data[p + 2] = b;
        data[p + 3] = v > 5 ? Math.min(255, v * 2) : 0;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  let frame = 0;
  function loop() {
    animId = requestAnimationFrame(loop);
    frame++;
    if (frame % 2 !== 0) return; // 30fps

    seedFire();
    for (let y = H - 1; y > 0; y--) {
      for (let x = 0; x < W; x++) {
        spreadFire(y * W + x);
      }
    }
    renderFire();
  }

  loop();
  window._fireAnimId = animId;
  window._fireCanvas = canvas;
})();

/* ===== INTRO LOGIC ===== */
let introStartTime = performance.now();

function skipIntro() {
  finishIntro();
}

function finishIntro() {
  const overlay = document.getElementById('intro-overlay');
  overlay.classList.add('fade-out');
  cancelAnimationFrame(window._fireAnimId);
  setTimeout(() => {
    overlay.style.display = 'none';
    const main = document.getElementById('main-site');
    main.classList.remove('hidden');
    main.classList.add('visible');
    initParticles();
    initCounters();
    initLiveNumbers();
    initScrollReveal();
  }, 800);
}

// Auto-finish intro after 3.5s
setTimeout(() => {
  if (document.getElementById('intro-overlay').style.display !== 'none') {
    finishIntro();
  }
}, 3500);

/* ===== PARTICLE SYSTEM ===== */
function initParticles() {
  const canvas = document.getElementById('particle-canvas');
  const ctx = canvas.getContext('2d');
  let W, H;
  const particles = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  const COLORS = ['#00f5ff', '#bf00ff', '#ff2200', '#ff8800', '#00ff88', '#ffffff'];

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x    = Math.random() * W;
      this.y    = Math.random() * H;
      this.size = Math.random() * 2 + 0.3;
      this.vx   = (Math.random() - 0.5) * 0.4;
      this.vy   = -Math.random() * 0.6 - 0.1;
      this.life = Math.random();
      this.maxLife = 0.6 + Math.random() * 0.4;
      this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      this.alpha = 0;
      this.type = Math.random() > 0.85 ? 'star' : 'dot';
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.life += 0.003;
      if (this.life < 0.2) {
        this.alpha = this.life / 0.2;
      } else if (this.life > this.maxLife - 0.2) {
        this.alpha = (this.maxLife - this.life) / 0.2;
      } else {
        this.alpha = 1;
      }
      if (this.life >= this.maxLife || this.y < -10) this.reset();
    }
    draw() {
      ctx.save();
      ctx.globalAlpha = this.alpha * 0.7;
      ctx.fillStyle = this.color;
      if (this.type === 'star') {
        ctx.shadowBlur = 6;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.shadowBlur = 4;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Create particles
  for (let i = 0; i < 180; i++) particles.push(new Particle());

  // Mouse interaction — attract particles
  let mouse = { x: W / 2, y: H / 2 };
  window.addEventListener('mousemove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    // Spawn burst particle on fast move
    if (Math.random() > 0.7) {
      const p = new Particle();
      p.x = mouse.x + (Math.random() - 0.5) * 20;
      p.y = mouse.y + (Math.random() - 0.5) * 20;
      p.size = Math.random() * 3 + 1;
      p.life = 0.1;
      p.maxLife = 0.4;
      p.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      particles.push(p);
      if (particles.length > 300) particles.shift();
    }
  });

  function loop() {
    requestAnimationFrame(loop);
    ctx.clearRect(0, 0, W, H);
    for (const p of particles) {
      p.update();
      p.draw();
    }
    // Draw connection lines between nearby particles
    ctx.save();
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 80) {
          const alpha = (1 - dist / 80) * 0.12;
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#00f5ff';
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  loop();
}

/* ===== COUNTER ANIMATION ===== */
function initCounters() {
  const counters = document.querySelectorAll('.stat-num[data-target]');
  counters.forEach(el => {
    const target = parseInt(el.dataset.target, 10);
    let current = 0;
    const duration = 2000;
    const steps = 60;
    const increment = target / steps;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current = Math.min(target, Math.round(increment * step));
      el.textContent = current.toLocaleString();
      if (step >= steps) clearInterval(timer);
    }, duration / steps);
  });
}

/* ===== LIVE NUMBERS FLUCTUATION ===== */
function initLiveNumbers() {
  function fluctuate(el, base, variance) {
    setInterval(() => {
      const val = base + Math.floor((Math.random() - 0.5) * variance * 2);
      el.textContent = val.toLocaleString();
    }, 2000 + Math.random() * 1000);
  }
  const lm = document.getElementById('live-matches');
  const lv = document.getElementById('live-viewers');
  if (lm) fluctuate(lm, 1492, 80);
  if (lv) fluctuate(lv, 38201, 1200);
}

/* ===== SCROLL REVEAL ===== */
function initScrollReveal() {
  const sections = document.querySelectorAll('.game-card, .arena-section, .leaderboard-section, .lb-row, .section-header');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.animation = 'revealUp 0.6s cubic-bezier(0.16,1,0.3,1) both';
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });

  // Add initial hidden state
  const style = document.createElement('style');
  style.textContent = `
    .game-card, .arena-section .arena-content, .leaderboard-section, .lb-row {
      opacity: 0;
    }
    @keyframes revealUp {
      from { opacity:0; transform: translateY(40px); }
      to   { opacity:1; transform: translateY(0); }
    }
  `;
  document.head.appendChild(style);

  sections.forEach((el, i) => {
    el.style.transitionDelay = `${i * 0.05}s`;
    observer.observe(el);
  });
}

/* ===== NAV ACTIVE STATE ON SCROLL ===== */
window.addEventListener('scroll', () => {
  const links = document.querySelectorAll('.nav-link');
  const sections = ['home', 'games', 'arena', 'leaderboard', 'contact'];
  let current = 'home';

  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el && window.scrollY >= el.offsetTop - 120) current = id;
  });

  links.forEach(l => {
    l.classList.toggle('active', l.getAttribute('href') === '#' + current);
  });
});

/* ===== CARD TILT EFFECT ===== */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.game-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `translateY(-8px) rotateX(${-y * 10}deg) rotateY(${x * 10}deg)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
});

/* ===== GLITCH CURSOR TRAIL ===== */
const trail = [];
let trailLength = 12;
for (let i = 0; i < trailLength; i++) trail.push({ x: 0, y: 0 });
let mouseX = 0, mouseY = 0;

window.addEventListener('mousemove', e => {
  mouseX = e.clientX;
  mouseY = e.clientY;
});

(function cursorLoop() {
  requestAnimationFrame(cursorLoop);
  trail.unshift({ x: mouseX, y: mouseY });
  if (trail.length > trailLength) trail.pop();
  // Nothing drawn here; particles handle it
})();

/* ===== HEADER PARALLAX ===== */
window.addEventListener('scroll', () => {
  const header = document.querySelector('.site-header');
  if (header) {
    header.style.background = window.scrollY > 50
      ? 'rgba(5,0,15,0.95)'
      : 'rgba(5,0,15,0.85)';
  }
});

/* ===== DYNAMIC BG COLOR SHIFT ===== */
let bgHue = 0;
setInterval(() => {
  bgHue = (bgHue + 0.5) % 360;
  document.documentElement.style.setProperty(
    '--bg-accent',
    `hsla(${bgHue}, 100%, 50%, 0.02)`
  );
}, 100);

/* ===== BUTTON CLICK RIPPLE ===== */
document.addEventListener('click', e => {
  const btn = e.target.closest('.cta-btn, .card-btn');
  if (!btn) return;
  const ripple = document.createElement('span');
  const rect = btn.getBoundingClientRect();
  ripple.style.cssText = `
    position:absolute;
    border-radius:50%;
    background:rgba(255,255,255,0.3);
    width:100px;height:100px;
    left:${e.clientX - rect.left - 50}px;
    top:${e.clientY - rect.top - 50}px;
    transform:scale(0);
    animation:rippleAnim 0.5s ease-out forwards;
    pointer-events:none;
  `;
  btn.style.position = 'relative';
  btn.style.overflow = 'hidden';
  btn.appendChild(ripple);
  setTimeout(() => ripple.remove(), 500);
});

const rippleStyle = document.createElement('style');
rippleStyle.textContent = `@keyframes rippleAnim { to { transform:scale(3); opacity:0; } }`;
document.head.appendChild(rippleStyle);
