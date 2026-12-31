// ตัวควบคุมหลักของหน้าเว็บปีใหม่ 2027
// จัดการการแยกลิงก์ (แฟน / เพื่อน), นับถอยหลังเวลาไทย (+07:00),
// ปลดล็อกซองตอน 00:00, คูปองแฟน และการสุ่มคำทำนายเพื่อน

(function () {
  "use strict";

  const CONFIG = window.NEW_YEAR_CONFIG;
  if (!CONFIG) return;

  const params = new URLSearchParams(window.location.search);
  const toParam = (params.get("to") || "").trim();
  const friendNameParam = (params.get("name") || "").trim().slice(0, 40);
  const isPreview = params.get("preview") === "1";
  const isInstantOpen = params.get("open") === "1";
  const isForceLock = params.get("lock") === "1";
  const simulatedSeconds = parseInt(params.get("countdown") || "", 10);
  const hasSimulatedCountdown =
    !Number.isNaN(simulatedSeconds) && simulatedSeconds > 0 && simulatedSeconds <= 3600;
  const shouldLockByConfig = CONFIG.lockUntilMidnight !== false;

  const isPartner = Boolean(CONFIG.partnerKey && toParam === CONFIG.partnerKey);
  const mode = isPartner ? "partner" : "friends";
  const modeData = isPartner ? CONFIG.partner : CONFIG.friends;
  const recipientName = isPartner
    ? modeData.recipientName
    : friendNameParam || modeData.defaultRecipient;

  // คำนวณเวลาเป้าหมาย (รองรับ ?countdown=10 สำหรับเทสต์จังหวะข้ามปี)
  let targetTimestamp = new Date(CONFIG.targetDate).getTime();
  if (hasSimulatedCountdown) {
    targetTimestamp = Date.now() + simulatedSeconds * 1000;
  }

  // DOM References
  const htmlEl = document.documentElement;
  const backdropImg = document.getElementById("backdrop-image");
  const skyCanvas = document.getElementById("sky-canvas");

  const audioBtn = document.getElementById("audio-toggle-btn");
  const audioLabel = document.getElementById("audio-toggle-label");
  const skyToggleBtn = document.getElementById("sky-toggle-btn");
  const skyToggleLabel = document.getElementById("sky-toggle-label");

  const envelopeStage = document.getElementById("envelope-stage");
  const stageKicker = document.getElementById("stage-kicker");
  const countdownPanel = document.getElementById("countdown-panel");
  const celebrationPanel = document.getElementById("celebration-panel");
  const celebrationThai = document.getElementById("celebration-thai");
  const lockedCaption = document.getElementById("locked-caption");

  const cdHours = document.getElementById("cd-hours");
  const cdMinutes = document.getElementById("cd-minutes");
  const cdSeconds = document.getElementById("cd-seconds");

  const envelopeEl = document.getElementById("envelope");
  const envelopeLabel = document.getElementById("envelope-label");
  const envelopeRecipient = document.getElementById("envelope-recipient");
  const waxSealBtn = document.getElementById("wax-seal-btn");
  const sealStatusText = document.getElementById("seal-status-text");
  const lockToast = document.getElementById("lock-toast");

  const letterStage = document.getElementById("letter-stage");
  const letterCrestImg = document.getElementById("letter-crest-img");
  const letterGreeting = document.getElementById("letter-greeting");
  const letterTitle = document.getElementById("letter-title");
  const letterBody = document.getElementById("letter-body");
  const letterSignoff = document.getElementById("letter-signoff");
  const letterSender = document.getElementById("letter-sender");

  const partnerBonus = document.getElementById("partner-bonus");
  const couponSectionTitle = document.getElementById("coupon-section-title");
  const couponSectionSubtitle = document.getElementById("coupon-section-subtitle");
  const couponsList = document.getElementById("coupons-list");
  const heartFinaleBtn = document.getElementById("heart-finale-btn");

  const friendsBonus = document.getElementById("friends-bonus");
  const fortuneSectionTitle = document.getElementById("fortune-section-title");
  const fortuneSectionSubtitle = document.getElementById("fortune-section-subtitle");
  const fortuneDrawBtn = document.getElementById("fortune-draw-btn");
  const fortuneBtnText = document.getElementById("fortune-btn-text");
  const fortuneResult = document.getElementById("fortune-result");
  const fortuneTier = document.getElementById("fortune-tier");
  const fortuneTitle = document.getElementById("fortune-title");
  const fortunePrediction = document.getElementById("fortune-prediction");
  const fortuneLuckyItem = document.getElementById("fortune-lucky-item");
  const fortuneOwner = document.getElementById("fortune-owner");
  const fortuneRedrawBtn = document.getElementById("fortune-redraw-btn");
  const grandFinaleBtn = document.getElementById("grand-finale-btn");

  const skyDock = document.getElementById("sky-dock");
  const dockFireBtn = document.getElementById("dock-fire-btn");
  const dockFireImg = document.getElementById("dock-fire-img");
  const dockFireLabel = document.getElementById("dock-fire-label");
  const dockReopenBtn = document.getElementById("dock-reopen-btn");

  // State
  let stageState = "LOCKED"; // LOCKED | UNLOCKED | OPENING | OPENED | SKY_VIEW
  let toastTimeout = 0;
  let lastSecondValue = -1;
  let lastFortuneIndex = -1;
  let isDrawingFortune = false;
  let countdownInterval = 0;

  // 1. ตั้งค่าธีมและภาพประจำโหมด
  htmlEl.setAttribute("data-theme", mode);
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute("content", isPartner ? "#100814" : "#070d1b");
  }

  backdropImg.src = isPartner
    ? "assets/images/bg-sparkler-warm.jpg"
    : "assets/images/bg-fireworks-night.jpg";

  letterCrestImg.src = isPartner
    ? "assets/images/frame-bleeding-heart.svg"
    : "assets/images/frame-art-nouveau.svg";

  if (isPartner) {
    dockFireImg.src = "assets/images/rose-ornament.svg";
    dockFireImg.classList.add("rose-art");
    dockFireLabel.textContent = "จุดพลุหัวใจ";
  } else {
    dockFireImg.src = "assets/images/wax-seal-gold.svg";
    dockFireImg.classList.add("seal-dock-art");
    dockFireLabel.textContent = "จุดพลุชุดใหญ่";
  }

  // 2. เติมข้อความจาก config.js ลง DOM อย่างปลอดภัยด้วย textContent
  envelopeLabel.textContent = modeData.envelopeLabel;
  envelopeRecipient.textContent = `ถึง ${recipientName}`;
  lockedCaption.textContent = modeData.lockedHint;
  celebrationThai.textContent = `${modeData.celebrationKicker} 2027`;

  letterGreeting.textContent = `ถึง ${recipientName}`;
  letterTitle.textContent = modeData.letterTitle;
  letterSignoff.textContent = modeData.signOff;
  letterSender.textContent = CONFIG.senderName;

  letterBody.innerHTML = "";
  (modeData.paragraphs || []).forEach((text, idx) => {
    const p = document.createElement("p");
    p.className = "letter-paragraph letter-block";
    p.style.setProperty("--block-i", String(idx + 1));
    p.textContent = text;
    letterBody.appendChild(p);
  });

  // 3. เริ่มระบบเสียงจริงและท้องฟ้าพลุ
  const audio = new window.RealAudioManager(mode);
  const fireworks = new window.FireworksEngine(skyCanvas, mode, {
    onBurst: (isFinale) => {
      audio.play(isFinale ? "finale" : "firework");
    }
  });
  fireworks.start();

  // 4. สร้างส่วนคูปอง (แฟน) หรือเสี่ยงทายคำทำนาย (เพื่อน)
  const CLAIM_STORAGE_KEY = `ny2027_claimed_${CONFIG.partnerKey || "partner"}`;

  function loadClaimedSet() {
    try {
      const raw = window.localStorage.getItem(CLAIM_STORAGE_KEY);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveClaimedSet(setObj) {
    try {
      window.localStorage.setItem(CLAIM_STORAGE_KEY, JSON.stringify(Array.from(setObj)));
    } catch (_) {
      // เงียบไว้ถ้าเบราว์เซอร์โหมดส่วนตัวปิด localStorage
    }
  }

  function renderPartnerCoupons() {
    partnerBonus.classList.remove("is-hidden");
    couponSectionTitle.textContent = modeData.couponSectionTitle;
    couponSectionSubtitle.textContent = modeData.couponSectionSubtitle;
    couponsList.innerHTML = "";

    const claimedSet = loadClaimedSet();

    (modeData.coupons || []).forEach((coupon, idx) => {
      const couponId = coupon.code || `coupon-${idx}`;
      const isClaimed = claimedSet.has(couponId);

      const ticket = document.createElement("div");
      ticket.className = `coupon-ticket${isClaimed ? " is-claimed" : ""}`;

      const copy = document.createElement("div");
      copy.className = "coupon-copy";

      const codeEl = document.createElement("span");
      codeEl.className = "coupon-code";
      codeEl.textContent = coupon.code || `NO. 2027-0${idx + 1}`;

      const titleEl = document.createElement("h4");
      titleEl.className = "coupon-title";
      titleEl.textContent = coupon.title;

      const detailEl = document.createElement("p");
      detailEl.className = "coupon-detail";
      detailEl.textContent = coupon.detail;

      const noteEl = document.createElement("p");
      noteEl.className = "coupon-note";
      noteEl.textContent = coupon.note || "";

      copy.append(codeEl, titleEl, detailEl, noteEl);

      const sealBtn = document.createElement("button");
      sealBtn.type = "button";
      sealBtn.className = "coupon-seal-btn";
      sealBtn.setAttribute("aria-pressed", String(isClaimed));
      sealBtn.setAttribute("aria-label", `เก็บสิทธิ์คูปอง ${coupon.title}`);

      const sealImg = document.createElement("img");
      sealImg.className = "coupon-seal-img";
      sealImg.src = "assets/images/wax-seal-ribbon.svg";
      sealImg.alt = "";

      const sealLabel = document.createElement("span");
      sealLabel.className = "coupon-seal-label";
      sealLabel.textContent = isClaimed ? "บันทึกแล้ว · 2027" : "แตะเก็บสิทธิ์";

      sealBtn.append(sealImg, sealLabel);
      sealBtn.addEventListener("click", () => {
        const already = ticket.classList.contains("is-claimed");
        if (already) {
          audio.play("stamp", 0.35);
          ticket.classList.remove("is-just-claimed");
          void ticket.offsetWidth;
          ticket.classList.add("is-just-claimed");
          return;
        }
        claimedSet.add(couponId);
        saveClaimedSet(claimedSet);
        ticket.classList.add("is-claimed", "is-just-claimed");
        sealBtn.setAttribute("aria-pressed", "true");
        sealLabel.textContent = "บันทึกแล้ว · 2027";
        audio.play("stamp");
        window.setTimeout(() => audio.play("chime", 0.34), 160);
      });

      ticket.append(copy, sealBtn);
      couponsList.appendChild(ticket);
    });
  }

  function setupFriendsFortune() {
    friendsBonus.classList.remove("is-hidden");
    fortuneSectionTitle.textContent = modeData.fortuneSectionTitle;
    fortuneSectionSubtitle.textContent = modeData.fortuneSectionSubtitle;
    fortuneOwner.textContent = `${recipientName} · 2027`;

    const fortunes = modeData.fortunes || [];
    if (!fortunes.length) return;

    function pickNextFortuneIndex() {
      if (fortunes.length === 1) return 0;
      let nextIdx = Math.floor(Math.random() * fortunes.length);
      if (nextIdx === lastFortuneIndex) {
        nextIdx = (nextIdx + 1) % fortunes.length;
      }
      lastFortuneIndex = nextIdx;
      return nextIdx;
    }

    function drawFortune() {
      if (isDrawingFortune) return;
      isDrawingFortune = true;
      fortuneDrawBtn.classList.add("is-drawing");
      fortuneBtnText.textContent = "กำลังเปิดคำทำนาย...";
      audio.play("paper");

      window.setTimeout(() => {
        const chosen = fortunes[pickNextFortuneIndex()];
        fortuneTier.textContent = chosen.tier;
        fortuneTitle.textContent = chosen.title;
        fortunePrediction.textContent = chosen.prediction;
        fortuneLuckyItem.textContent = chosen.luckyItem;

        fortuneResult.classList.remove("is-hidden", "is-revealing");
        void fortuneResult.offsetWidth;
        fortuneResult.classList.add("is-revealing");

        fortuneDrawBtn.classList.remove("is-drawing");
        fortuneBtnText.textContent = "สุ่มใบใหม่";
        isDrawingFortune = false;

        audio.play("chime");
        fireworks.launchTo(window.innerWidth * 0.5, window.innerHeight * 0.24, {
          shape: "double"
        });
      }, 520);
    }

    fortuneDrawBtn.addEventListener("click", drawFortune);
    fortuneRedrawBtn.addEventListener("click", drawFortune);
  }

  if (isPartner) {
    renderPartnerCoupons();
  } else {
    setupFriendsFortune();
  }

  // 5. ปุ่มเหรียญกระดิ่งเปิด/ปิดเสียง
  audioBtn.addEventListener("click", () => {
    const isOn = audio.toggle();
    audioBtn.setAttribute("aria-checked", String(isOn));
    audioLabel.textContent = isOn ? "ปิดเสียง" : "เปิดเสียง";
    audioBtn.classList.remove("is-ringing");
    void audioBtn.offsetWidth;
    audioBtn.classList.add("is-ringing");
  });

  // 6. การนับถอยหลังและการเปลี่ยนผ่านตอน 00:00:00
  function pad2(n) {
    return String(Math.max(0, n)).padStart(2, "0");
  }

  function formatRemainingThai(ms) {
    const totalSec = Math.ceil(ms / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) return `อีก ${hrs} ชั่วโมง ${mins} นาที ${secs} วินาที จะเปิดซองได้`;
    if (mins > 0) return `อีก ${mins} นาที ${secs} วินาที จะเปิดซองได้`;
    return `อีก ${secs} วินาที จะเปิดซองได้`;
  }

  function showLockToast(message) {
    lockToast.textContent = message;
    lockToast.classList.add("is-visible");
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => {
      lockToast.classList.remove("is-visible");
    }, 2400);
  }

  function triggerTickPulse(el) {
    el.classList.remove("is-ticking");
    void el.offsetWidth;
    el.classList.add("is-ticking");
  }

  function unlockEnvelope(withFinaleShow) {
    if (stageState !== "LOCKED") return;
    stageState = "UNLOCKED";
    window.clearInterval(countdownInterval);

    document.body.classList.remove("state-locked");
    document.body.classList.add("state-unlocked");
    stageKicker.textContent = modeData.celebrationKicker;
    sealStatusText.textContent = modeData.unlockedPrompt;
    waxSealBtn.setAttribute("aria-label", modeData.unlockedPrompt);
    lockToast.classList.remove("is-visible");

    countdownPanel.classList.add("is-fading");

    if (withFinaleShow) {
      fireworks.launchGrandFinale();
      window.setTimeout(() => audio.play("chime"), 320);
    }

    const revealDelay = withFinaleShow ? 420 : 0;
    window.setTimeout(() => {
      countdownPanel.classList.add("is-hidden");
      celebrationPanel.classList.remove("is-hidden");
      envelopeEl.classList.remove("is-locked");
      envelopeEl.classList.add("is-unlocked");
    }, revealDelay);
  }

  function updateCountdown() {
    const remaining = targetTimestamp - Date.now();
    if (remaining <= 0) {
      cdHours.textContent = "00";
      cdMinutes.textContent = "00";
      cdSeconds.textContent = "00";
      unlockEnvelope(true);
      return;
    }

    const totalSec = Math.ceil(remaining / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    cdHours.textContent = pad2(hrs);
    cdMinutes.textContent = pad2(mins);

    if (secs !== lastSecondValue) {
      lastSecondValue = secs;
      cdSeconds.textContent = pad2(secs);
      triggerTickPulse(cdSeconds);

      if (totalSec <= 10) {
        countdownPanel.classList.add("is-final-ten");
        fireworks.spawnEmberRise();
      }
    }
  }

  // 7. จังหวะเปิดซอง 3 ขั้นตอน และการพับดูพลุเต็มจอ
  function openEnvelope() {
    if (stageState !== "UNLOCKED") return;
    stageState = "OPENING";
    envelopeEl.classList.add("is-opening");
    audio.play("paper");

    window.setTimeout(() => {
      envelopeStage.classList.add("is-exiting");
    }, 520);

    window.setTimeout(() => {
      envelopeStage.classList.add("is-hidden");
      letterStage.classList.remove("is-hidden", "is-folding");
      skyToggleBtn.classList.remove("is-hidden");
      skyToggleLabel.textContent = "ชมพลุ";
      window.scrollTo({ top: 0, behavior: "instant" });

      requestAnimationFrame(() => {
        letterStage.classList.add("is-visible");
      });

      stageState = "OPENED";
      audio.play("chime", 0.36);
      fireworks.launchTo(window.innerWidth * 0.26, window.innerHeight * 0.25);
      window.setTimeout(() => {
        fireworks.launchTo(window.innerWidth * 0.74, window.innerHeight * 0.25);
      }, 280);
    }, 860);
  }

  function enterSkyView(triggerSpecialShow) {
    if (stageState !== "OPENED") return;
    stageState = "SKY_VIEW";
    letterStage.classList.remove("is-visible");
    letterStage.classList.add("is-folding");
    skyToggleLabel.textContent = "เปิดจดหมาย";
    skyToggleBtn.setAttribute("aria-label", "เปิดอ่านจดหมายอีกครั้ง");

    window.setTimeout(() => {
      letterStage.classList.add("is-hidden");
      skyDock.classList.remove("is-hidden");
    }, 280);

    if (triggerSpecialShow) {
      if (isPartner) {
        fireworks.launchHeartShower();
      } else {
        fireworks.launchGrandFinale();
      }
    }
  }

  function reopenLetter() {
    if (stageState !== "SKY_VIEW") return;
    stageState = "OPENED";
    skyDock.classList.add("is-hidden");
    letterStage.classList.remove("is-hidden", "is-folding");
    skyToggleLabel.textContent = "ชมพลุ";
    skyToggleBtn.setAttribute("aria-label", "พับจดหมายเพื่อชมพลุเต็มจอ");
    audio.play("paper", 0.45);
    requestAnimationFrame(() => {
      letterStage.classList.add("is-visible");
    });
  }

  // Event Listeners
  waxSealBtn.addEventListener("click", () => {
    if (stageState === "LOCKED") {
      envelopeEl.classList.remove("is-shuddering");
      void envelopeEl.offsetWidth;
      envelopeEl.classList.add("is-shuddering");
      audio.play("stamp", 0.35);
      showLockToast(formatRemainingThai(targetTimestamp - Date.now()));
      return;
    }
    if (stageState === "UNLOCKED") {
      openEnvelope();
    }
  });

  skyToggleBtn.addEventListener("click", () => {
    if (stageState === "OPENED") {
      enterSkyView(false);
    } else if (stageState === "SKY_VIEW") {
      reopenLetter();
    }
  });

  heartFinaleBtn.addEventListener("click", () => enterSkyView(true));
  grandFinaleBtn.addEventListener("click", () => enterSkyView(true));
  dockReopenBtn.addEventListener("click", reopenLetter);
  dockFireBtn.addEventListener("click", () => {
    if (isPartner) {
      fireworks.launchHeartShower();
    } else {
      fireworks.launchGrandFinale();
    }
  });

  // แตะพื้นที่ว่างบนท้องฟ้าเพื่อจุดพลุได้ทันที โดยไม่ชนกับการ์ดหรือปุ่ม
  document.addEventListener("pointerdown", (e) => {
    if (e.button && e.button !== 0) return;
    const interactive = e.target.closest(
      "button, a, .envelope, .letter-card, .countdown-grid, .sky-dock, .top-controls"
    );
    if (interactive) return;

    const targetY = Math.min(e.clientY, window.innerHeight * 0.78);
    fireworks.launchTo(e.clientX, targetY);
  });

  // 8. เริ่มต้นสถานะตามเวลาจริงหรือพารามิเตอร์ทดสอบ
  const shouldStartUnlocked =
    isInstantOpen ||
    isPreview ||
    (!hasSimulatedCountdown && !isForceLock && (!shouldLockByConfig || targetTimestamp <= Date.now()));

  if (shouldStartUnlocked) {
    unlockEnvelope(false);
    if (isInstantOpen) {
      stageState = "OPENED";
      envelopeStage.classList.add("is-hidden");
      letterStage.classList.remove("is-hidden");
      letterStage.classList.add("is-visible");
      skyToggleBtn.classList.remove("is-hidden");
      skyToggleLabel.textContent = "ชมพลุ";
    } else {
      // ยิงพลุต้อนรับเบาๆ 2 ลูกเมื่อเปิดในโหมดหลัง 00:00
      window.setTimeout(() => {
        fireworks.launchTo(window.innerWidth * 0.28, window.innerHeight * 0.24, { silent: true });
      }, 420);
      window.setTimeout(() => {
        fireworks.launchTo(window.innerWidth * 0.72, window.innerHeight * 0.26, { silent: true });
      }, 860);
    }
  } else {
    updateCountdown();
    countdownInterval = window.setInterval(updateCountdown, 250);
  }
})();
