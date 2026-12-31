// Engine ท้องฟ้าดาวและพลุบน HTML5 Canvas
// คุมความเร็วด้วย Delta-Time เพื่อให้ลื่นเท่ากันทั้งจอ 60Hz, 120Hz และ 144Hz
// และจำกัดจำนวนอนุภาคตามกำลังเครื่องมือถืออัตโนมัติ

(function () {
  "use strict";

  const PALETTES = {
    partner: ["#f7d6d2", "#e8a2ad", "#f4b4c0", "#f3d8a8", "#fff6f2"],
    friends: ["#f6e2ae", "#e5c374", "#fff6df", "#9dc4ff", "#f29d9d", "#a8e0ca"]
  };

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  class FireworksEngine {
    constructor(canvas, mode, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: true });
      this.mode = mode === "partner" ? "partner" : "friends";
      this.onBurst = (options && options.onBurst) || function () {};
      this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.reducedMotion = this.reducedMotionQuery.matches;

      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.isLowBudget = this.detectLowBudget();

      this.stars = [];
      this.shootingStars = [];
      this.rockets = [];
      this.particles = [];
      this.embers = [];
      this.timers = [];

      this.running = false;
      this.rafId = 0;
      this.lastTime = 0;
      this.nextShootingStarAt = performance.now() + rand(5000, 11000);

      this.resize = this.resize.bind(this);
      this.loop = this.loop.bind(this);
      this.handleVisibility = this.handleVisibility.bind(this);

      this.resize();
      window.addEventListener("resize", this.resize, { passive: true });
      document.addEventListener("visibilitychange", this.handleVisibility);

      if (this.reducedMotionQuery.addEventListener) {
        this.reducedMotionQuery.addEventListener("change", (e) => {
          this.reducedMotion = e.matches;
          this.initStars();
        });
      }
    }

    detectLowBudget() {
      const narrow = window.innerWidth < 640;
      const lowCores =
        typeof navigator.hardwareConcurrency === "number" &&
        navigator.hardwareConcurrency <= 4;
      return narrow || lowCores;
    }

    get maxParticles() {
      if (this.reducedMotion) return 80;
      return this.isLowBudget ? 260 : 520;
    }

    get burstCount() {
      if (this.reducedMotion) return 18;
      return this.isLowBudget ? 48 : 84;
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.isLowBudget = this.detectLowBudget();

      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;

      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.initStars();
    }

    initStars() {
      const count = this.reducedMotion ? 45 : this.isLowBudget ? 58 : 112;
      this.stars = [];
      for (let i = 0; i < count; i += 1) {
        this.stars.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height * 0.82,
          r: rand(0.6, 1.85),
          baseAlpha: rand(0.22, 0.78),
          phase: rand(0, Math.PI * 2),
          speed: rand(0.008, 0.024),
          tint:
            Math.random() > 0.7
              ? this.mode === "partner"
                ? "#f6d5d1"
                : "#f6e2ae"
              : "#ffffff"
        });
      }
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }

    stop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
    }

    handleVisibility() {
      if (document.hidden) {
        this.stop();
      } else {
        this.start();
      }
    }

    schedule(fn, delayMs) {
      const id = window.setTimeout(() => {
        this.timers = this.timers.filter((item) => item !== id);
        if (!document.hidden) fn();
      }, delayMs);
      this.timers.push(id);
    }

    pickColor() {
      const list = PALETTES[this.mode];
      return list[Math.floor(Math.random() * list.length)];
    }

    launchTo(targetX, targetY, opts) {
      const options = opts || {};
      const shape =
        options.shape ||
        (this.mode === "partner"
          ? Math.random() < 0.74
            ? "heart"
            : "ring"
          : Math.random() < 0.45
          ? "double"
          : "burst");

      if (this.reducedMotion) {
        this.explode(targetX, targetY, shape, options.color || this.pickColor(), options.silent);
        return;
      }

      const startX = Math.max(
        this.width * 0.12,
        Math.min(this.width * 0.88, targetX + rand(-60, 60))
      );
      const startY = this.height + 12;
      const dx = targetX - startX;
      const dy = targetY - startY;
      const distance = Math.hypot(dx, dy);
      const durationFrames = Math.max(24, Math.min(46, distance / 16));

      this.rockets.push({
        startX,
        startY,
        x: startX,
        y: startY,
        prevX: startX,
        prevY: startY,
        targetX,
        targetY,
        elapsed: 0,
        duration: durationFrames,
        shape,
        color: options.color || this.pickColor(),
        silent: Boolean(options.silent)
      });
    }

    explode(x, y, shape, primaryColor, silent) {
      if (!silent) {
        this.onBurst(false);
      }

      const count = this.burstCount;
      const secondaryColor = this.pickColor();

      // ตัดอนุภาคเก่าออกถ้าแตะรัวเกินงบประมาณ เพื่อคง 60fps บนมือถือ
      const overflow = this.particles.length + count - this.maxParticles;
      if (overflow > 0) {
        this.particles.splice(0, Math.min(overflow, this.particles.length));
      }

      if (shape === "heart") {
        const scale = this.isLowBudget ? 0.2 : 0.26;
        for (let i = 0; i < count; i += 1) {
          const t = (Math.PI * 2 * i) / count;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(
            13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t)
          );
          const jitter = rand(0.92, 1.08);
          this.particles.push({
            x,
            y,
            prevX: x,
            prevY: y,
            vx: hx * scale * jitter,
            vy: hy * scale * jitter,
            alpha: 1,
            decay: rand(0.012, 0.019),
            size: rand(1.6, 2.8),
            color: i % 4 === 0 ? "#fff6f2" : primaryColor,
            gravity: 0.028,
            drag: 0.962,
            glitter: Math.random() < 0.45
          });
        }
        return;
      }

      const isDouble = shape === "double";
      for (let i = 0; i < count; i += 1) {
        const angle =
          shape === "ring"
            ? (Math.PI * 2 * i) / count
            : Math.random() * Math.PI * 2;
        const innerRing = isDouble && i % 3 === 0;
        const speed = innerRing
          ? rand(1.7, 2.8)
          : shape === "ring"
          ? rand(3.5, 4.3)
          : rand(1.8, 5.4);

        this.particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: rand(0.012, 0.021),
          size: innerRing ? rand(1.5, 2.2) : rand(1.6, 2.9),
          color: innerRing ? secondaryColor : primaryColor,
          gravity: 0.042,
          drag: 0.976,
          glitter: Math.random() < 0.35
        });
      }
    }

    spawnEmberRise() {
      if (this.reducedMotion) return;
      const qty = this.isLowBudget ? 5 : 9;
      for (let i = 0; i < qty; i += 1) {
        this.embers.push({
          x: rand(this.width * 0.16, this.width * 0.84),
          y: this.height + rand(0, 20),
          vx: rand(-0.35, 0.35),
          vy: rand(-2.2, -3.6),
          alpha: rand(0.55, 0.95),
          decay: rand(0.008, 0.014),
          size: rand(1.2, 2.4),
          color: this.pickColor()
        });
      }
    }

    launchHeartShower() {
      const spots = [
        [0.28, 0.34, 0],
        [0.72, 0.32, 340],
        [0.5, 0.24, 720],
        [0.34, 0.44, 1180],
        [0.66, 0.42, 1600],
        [0.5, 0.3, 2100]
      ];
      spots.forEach(([rx, ry, delay]) => {
        this.schedule(() => {
          this.launchTo(this.width * rx, this.height * ry, { shape: "heart" });
        }, delay);
      });
    }

    launchGrandFinale() {
      this.onBurst(true);
      const count = this.isLowBudget ? 9 : 12;
      for (let i = 0; i < count; i += 1) {
        const delay = i * 290 + rand(0, 90);
        this.schedule(() => {
          const tx = rand(this.width * 0.16, this.width * 0.84);
          const ty = rand(this.height * 0.16, this.height * 0.48);
          this.launchTo(tx, ty, {
            shape: this.mode === "partner" && i % 2 === 0 ? "heart" : i % 2 === 0 ? "double" : "burst",
            silent: i > 0 && i % 2 === 1
          });
        }, delay);
      }
    }

    spawnShootingStar() {
      this.shootingStars.push({
        x: rand(this.width * 0.15, this.width * 0.85),
        y: rand(20, this.height * 0.3),
        vx: rand(6.5, 10.5) * (Math.random() < 0.5 ? 1 : -1),
        vy: rand(2.2, 4.4),
        life: 1,
        length: rand(55, 95)
      });
    }

    loop(now) {
      if (!this.running) return;
      const rawDt = (now - this.lastTime) / 16.6667;
      const dt = Math.max(0.25, Math.min(rawDt, 2.2));
      this.lastTime = now;

      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // 1. ดาวกะพริบ
      for (let i = 0; i < this.stars.length; i += 1) {
        const s = this.stars[i];
        if (!this.reducedMotion) {
          s.phase += s.speed * dt;
        }
        const alpha = this.reducedMotion
          ? s.baseAlpha
          : s.baseAlpha * (0.55 + 0.45 * Math.sin(s.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. ดาวตกนานๆ ครั้ง
      if (!this.reducedMotion && now >= this.nextShootingStarAt) {
        this.spawnShootingStar();
        this.nextShootingStarAt = now + rand(8000, 15000);
      }

      for (let i = this.shootingStars.length - 1; i >= 0; i -= 1) {
        const st = this.shootingStars[i];
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        st.life -= 0.025 * dt;
        if (st.life <= 0) {
          this.shootingStars.splice(i, 1);
          continue;
        }
        const tailX = st.x - st.vx * 4.5;
        const tailY = st.y - st.vy * 4.5;
        const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 248, 232, ${st.life})`);
        grad.addColorStop(1, "rgba(255, 248, 232, 0)");
        ctx.globalAlpha = 1;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }

      // 3. ประกายไฟลอยขึ้นช่วง 10 วินาทีสุดท้าย
      for (let i = this.embers.length - 1; i >= 0; i -= 1) {
        const e = this.embers[i];
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.alpha -= e.decay * dt;
        if (e.alpha <= 0) {
          this.embers.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = e.alpha;
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. ลูกพลุพุ่งขึ้น
      ctx.lineCap = "round";
      for (let i = this.rockets.length - 1; i >= 0; i -= 1) {
        const r = this.rockets[i];
        r.prevX = r.x;
        r.prevY = r.y;
        r.elapsed += dt;
        const progress = Math.min(1, r.elapsed / r.duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        r.x = r.startX + (r.targetX - r.startX) * eased;
        r.y = r.startY + (r.targetY - r.startY) * eased;

        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(r.prevX, r.prevY);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (progress >= 1) {
          this.explode(r.targetX, r.targetY, r.shape, r.color, r.silent);
          this.rockets.splice(i, 1);
        }
      }

      // 5. อนุภาคพลุแตก
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.prevX = p.x;
        p.prevY = p.y;
        const dragPow = Math.pow(p.drag, dt);
        p.vx *= dragPow;
        p.vy = p.vy * dragPow + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha -= p.decay * dt;

        if (p.alpha <= 0.02) {
          this.particles.splice(i, 1);
          continue;
        }

        const flicker = p.glitter ? (Math.random() > 0.35 ? 1 : 0.4) : 1;
        ctx.globalAlpha = Math.max(0, p.alpha * flicker);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.prevX, p.prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  window.FireworksEngine = FireworksEngine;
})();
