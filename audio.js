// ตัวจัดการเสียงจากไฟล์ MP3 บันทึกจริงทั้งหมดใน assets/audio/
// ไม่มีการสังเคราะห์หรือเจนเสียงด้วยโค้ด และเคารพกติกา autoplay ของมือถือ/LINE

(function () {
  "use strict";

  function createPool(sources, copiesPerSource, volume) {
    const items = [];
    sources.forEach((src) => {
      for (let i = 0; i < copiesPerSource; i += 1) {
        const audio = new Audio(src);
        audio.preload = "auto";
        audio.volume = volume;
        items.push(audio);
      }
    });
    return { items, cursor: 0 };
  }

  class RealAudioManager {
    constructor(mode) {
      this.mode = mode === "partner" ? "partner" : "friends";
      this.enabled = false;
      this.wasPlayingBeforeHidden = false;
      this.initialized = false;

      this.bgm = null;
      this.pools = null;

      document.addEventListener("visibilitychange", () => {
        if (!this.bgm) return;
        if (document.hidden) {
          this.wasPlayingBeforeHidden = this.enabled && !this.bgm.paused;
          this.bgm.pause();
        } else if (this.wasPlayingBeforeHidden && this.enabled) {
          this.bgm.play().catch(() => {});
        }
      });
    }

    initIfNeeded() {
      if (this.initialized) return;
      this.initialized = true;

      const bgmSrc =
        this.mode === "partner"
          ? "assets/audio/bgm-partner.mp3"
          : "assets/audio/bgm-friends.mp3";

      this.bgm = new Audio(bgmSrc);
      this.bgm.loop = true;
      this.bgm.preload = "metadata";
      this.bgm.volume = this.mode === "partner" ? 0.28 : 0.22;

      // ใช้ pool หลายช่องเพื่อให้เสียงพลุซ้อนกันได้ลื่นเวลาแตะรัวๆ
      this.pools = {
        firework: createPool(
          [
            "assets/audio/firework-boom-1.mp3",
            "assets/audio/firework-boom-2.mp3",
            "assets/audio/firework-boom-3.mp3"
          ],
          2,
          0.42
        ),
        finale: createPool(["assets/audio/firework-finale.mp3"], 2, 0.5),
        paper: createPool(["assets/audio/paper-open.mp3"], 2, 0.58),
        chime: createPool(["assets/audio/chime-reveal.mp3"], 2, 0.45),
        stamp: createPool(["assets/audio/stamp-thump.mp3"], 2, 0.52)
      };
    }

    toggle() {
      this.initIfNeeded();
      this.enabled = !this.enabled;

      if (this.enabled) {
        if (this.bgm) {
          this.bgm.play().catch(() => {});
        }
        this.play("chime", 0.34);
      } else {
        if (this.bgm) {
          this.bgm.pause();
        }
        this.stopAllSfx();
      }
      return this.enabled;
    }

    stopAllSfx() {
      if (!this.pools) return;
      Object.values(this.pools).forEach((pool) => {
        pool.items.forEach((audio) => {
          audio.pause();
          audio.currentTime = 0;
        });
      });
    }

    play(name, volumeOverride) {
      if (!this.enabled) return;
      this.initIfNeeded();
      const pool = this.pools && this.pools[name];
      if (!pool || !pool.items.length) return;

      const audio = pool.items[pool.cursor];
      pool.cursor = (pool.cursor + 1) % pool.items.length;

      try {
        audio.pause();
        audio.currentTime = 0;
        if (typeof volumeOverride === "number") {
          audio.volume = volumeOverride;
        }
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {});
        }
      } catch (_) {
        // ข้ามเงียบๆ กรณีเบราว์เซอร์บล็อกเสียงชั่วคราว
      }
    }
  }

  window.RealAudioManager = RealAudioManager;
})();
