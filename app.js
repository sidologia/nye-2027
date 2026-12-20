document.addEventListener("DOMContentLoaded", () => {
  const urlParams = new URLSearchParams(window.location.search);
  const isPreview = urlParams.get("preview") === "true";

  const midnightTimestamp = new Date(SITE_CONFIG.schedule.midnightTime).getTime();

  // Persistent state in localStorage
  const STORAGE_KEY = "aya_nye_2027_unlocks";
  let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
    unlockedGifts: [],
    postLetterUnlocked: false
  };

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    updateProgressUI();
  }

  function isMidnightReached() {
    return isPreview || Date.now() >= midnightTimestamp;
  }

  // --- 0. GENTLE SCROLL FADE-IN OBSERVER ---
  const scrollObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          scrollObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
  );

  document.querySelectorAll(".reveal-on-scroll").forEach((el) => {
    scrollObserver.observe(el);
  });

  // --- 1. MIDNIGHT COUNTDOWN & AUTO-UNLOCK ---
  let midnightCelebrated = false;

  function updateTimers() {
    const now = Date.now();
    const labelEl = document.getElementById("countdown-label");
    const timerEl = document.getElementById("countdown-timer");
    const modalTimerEl = document.getElementById("modal-timer");
    const lockIcon = document.getElementById("gifts-lock-icon");
    const timelockModal = document.getElementById("timelock-modal");

    if (now < midnightTimestamp) {
      const diff = midnightTimestamp - now;
      const formatted = formatDuration(diff);
      labelEl.textContent = "Midnight in";
      timerEl.textContent = formatted;
      if (modalTimerEl) modalTimerEl.textContent = formatted;
      if (isPreview) lockIcon.textContent = "✦";
    } else {
      labelEl.textContent = "";
      timerEl.textContent = "Happy New Year 2027 ✦";
      lockIcon.textContent = "✦";

      if (!midnightCelebrated) {
        midnightCelebrated = true;
        launchFireworks(15000);

        if (!timelockModal.classList.contains("hidden")) {
          timelockModal.classList.add("hidden");
          switchView("gifts");
        }
      }
    }
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = String(Math.floor(totalSec / 3600)).padStart(2, "0");
    const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    return `${hrs}:${mins}:${secs}`;
  }

  setInterval(updateTimers, 1000);
  updateTimers();

  // --- 2. LOAD CURATED FILM PRINTS FROM OUR-MAP REPO ---
  async function loadRoadmap() {
    const timeline = document.getElementById("polaroid-timeline");
    const loader = document.getElementById("roadmap-loader");
    const { username, repo, branch, folder } = SITE_CONFIG.github;

    const processed = await Promise.all(
      SITE_CONFIG.selectedPhotos.map(async (item) => {
        const rawUrl = `https://raw.githubusercontent.com/${username}/${repo}/${branch}/${folder}/${encodeURIComponent(item.file)}`;
        let displayUrl = rawUrl;
        let dateObj = item.fallbackDate ? new Date(item.fallbackDate) : new Date();

        try {
          const res = await fetch(rawUrl);
          if (res.ok) {
            const blob = await res.blob();
            if (window.exifr) {
              const exif = await exifr.parse(blob, ["DateTimeOriginal", "CreateDate"]);
              const rawDate = exif?.DateTimeOriginal || exif?.CreateDate;
              if (rawDate) dateObj = new Date(rawDate);
            }
            if (item.file.toLowerCase().endsWith(".heic") && window.heic2any) {
              const converted = await heic2any({ blob, toType: "image/jpeg", quality: 0.85 });
              displayUrl = URL.createObjectURL(Array.isArray(converted) ? converted[0] : converted);
            } else {
              displayUrl = URL.createObjectURL(blob);
            }
          }
        } catch (err) {
          console.warn("Could not read metadata for", item.file, err);
        }

        return {
          ...item,
          displayUrl,
          dateObj,
          formattedDate: dateObj.toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric"
          })
        };
      })
    );

    processed.sort((a, b) => a.dateObj - b.dateObj);
    loader.classList.add("hidden");

    processed.forEach((photo, idx) => {
      const side = idx % 2 === 0 ? "left" : "right";
      const frameNum = String(idx + 1).padStart(2, "0");
      const card = document.createElement("div");
      card.className = `roadmap-item reveal-on-scroll ${side}`;
      card.innerHTML = `
        <div class="film-print">
          <div class="film-top-strip">
            <span>ARCHIVE • ${frameNum}</span>
            <span>35MM</span>
          </div>
          <div class="film-frame">
            <img src="${photo.displayUrl}" alt="${photo.formattedDate}" loading="lazy" />
          </div>
          <div class="film-footer">
            <span class="film-date">${photo.formattedDate}</span>
            ${photo.caption ? `<span class="film-caption">${photo.caption}</span>` : ""}
          </div>
        </div>
      `;

      const printEl = card.querySelector(".film-print");
      printEl.addEventListener("click", () => openPhotoZoom(photo, frameNum, card, printEl));
      timeline.appendChild(card);
      scrollObserver.observe(card);
    });
  }

  // --- 2B. FOCUS ANIMATION + 3D HOLD & SPIN CONTROLLER ---
  const photoModal = document.getElementById("photo-modal");
  const stage3d = document.getElementById("film-3d-stage");
  const card3d = document.getElementById("film-3d-card");
  const timelineEl = document.getElementById("polaroid-timeline");

  let rotY = 0;
  let rotX = 0;
  let isHolding = false;
  let hasDragged = false;
  let startPointerX = 0;
  let startPointerY = 0;
  let startRotY = 0;
  let holdTimer = null;
  let turntableRaf = null;
  let activeTimelineItem = null;
  let activePrintEl = null;

  function applyCardTransform(smooth = false) {
    card3d.style.transition = smooth
      ? "transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)"
      : "none";
    card3d.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
  }

  function openPhotoZoom(photo, frameNum, itemEl, printEl) {
    // 1. Highlight clicked print and dim surroundings briefly before focusing
    activeTimelineItem = itemEl;
    activePrintEl = printEl;
    timelineEl.classList.add("has-focused");
    itemEl.classList.add("is-selected-item");
    printEl.classList.add("is-launching");

    // 2. Capture exact origin coordinates so the 3D print flies in from this spot
    const rect = printEl.getBoundingClientRect();
    const originX = rect.left + rect.width / 2 - window.innerWidth / 2;
    const originY = rect.top + rect.height / 2 - window.innerHeight / 2;
    const originScale = Math.min(rect.width / 420, 0.82);

    // 3. Populate front & back faces
    document.getElementById("zoom-img").src = photo.displayUrl;
    document.getElementById("zoom-date").textContent = photo.formattedDate;
    document.getElementById("zoom-caption").textContent = photo.caption || "";
    document.getElementById("zoom-frame-label").textContent = `ARCHIVE • ${frameNum}`;

    document.getElementById("zoom-back-date").textContent = photo.formattedDate;
    document.getElementById("zoom-back-frame").textContent = `NO. ${frameNum}`;
    document.getElementById("zoom-back-note").textContent =
      photo.backNote || photo.caption || "Another favorite moment from our 2026 story.";

    // 4. Reset rotation & set origin offset
    rotY = -16; // Slight 3D preview angle during entrance
    rotX = 4;
    applyCardTransform(false);

    stage3d.style.setProperty("--origin-x", `${originX}px`);
    stage3d.style.setProperty("--origin-y", `${originY}px`);
    stage3d.style.setProperty("--origin-scale", `${originScale}`);
    stage3d.classList.add("is-entering");

    // 5. Open modal after brief launch beat and glide into center focus
    setTimeout(() => {
      photoModal.classList.remove("hidden");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          stage3d.classList.remove("is-entering");
          rotY = 0;
          rotX = 0;
          applyCardTransform(true);
        });
      });
    }, 170);
  }

  function closePhotoZoom() {
    clearTimeout(holdTimer);
    cancelAnimationFrame(turntableRaf);
    isHolding = false;
    photoModal.classList.add("hidden");

    if (timelineEl) timelineEl.classList.remove("has-focused");
    if (activeTimelineItem) activeTimelineItem.classList.remove("is-selected-item");
    if (activePrintEl) activePrintEl.classList.remove("is-launching");
  }

  // Hold & drag (or stationary hold) to spin the print in 3D
  card3d.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    isHolding = true;
    hasDragged = false;
    startPointerX = e.clientX;
    startPointerY = e.clientY;
    startRotY = rotY;
    card3d.classList.add("is-grabbing");
    card3d.setPointerCapture(e.pointerId);
    applyCardTransform(false);

    // If held stationary for >280ms, gently spin like a turntable until released
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => {
      if (!isHolding || hasDragged) return;
      function spinLoop() {
        if (!isHolding || hasDragged) return;
        rotY += 1.65;
        applyCardTransform(false);
        turntableRaf = requestAnimationFrame(spinLoop);
      }
      spinLoop();
    }, 280);
  });

  card3d.addEventListener("pointermove", (e) => {
    if (!isHolding) return;
    const dx = e.clientX - startPointerX;
    const dy = e.clientY - startPointerY;

    if (!hasDragged && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
      hasDragged = true;
      clearTimeout(holdTimer);
      cancelAnimationFrame(turntableRaf);
      startPointerX = e.clientX;
      startPointerY = e.clientY;
      startRotY = rotY;
      return;
    }

    if (hasDragged) {
      rotY = startRotY + dx * 0.72;
      rotX = Math.max(-18, Math.min(18, -dy * 0.25));
      applyCardTransform(false);
    }
  });

  function releasePrint(e) {
    if (!isHolding) return;
    isHolding = false;
    clearTimeout(holdTimer);
    cancelAnimationFrame(turntableRaf);
    card3d.classList.remove("is-grabbing");
    if (e && e.pointerId !== undefined && card3d.hasPointerCapture(e.pointerId)) {
      card3d.releasePointerCapture(e.pointerId);
    }

    // Settle cleanly onto whichever side (front or back) is facing forward
    rotY = Math.round(rotY / 180) * 180;
    rotX = 0;
    applyCardTransform(true);
  }

  card3d.addEventListener("pointerup", releasePrint);
  card3d.addEventListener("pointercancel", releasePrint);

  document.getElementById("flip-print-btn").addEventListener("click", () => {
    rotY += 180;
    rotX = 0;
    applyCardTransform(true);
  });

  document.getElementById("close-photo-modal").addEventListener("click", closePhotoZoom);
  photoModal.addEventListener("click", (e) => {
    if (e.target === photoModal) closePhotoZoom();
  });

  // --- 3. VIEW NAVIGATION & 12:00 AM TIME GATE ---
  function switchView(viewName) {
    if (viewName === "gifts" && !isMidnightReached()) {
      document.getElementById("timelock-modal").classList.remove("hidden");
      return;
    }

    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));

    if (viewName === "gifts") {
      document.getElementById("gifts-view").classList.add("active");
      document.getElementById("tab-gifts").classList.add("active");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      document.getElementById("roadmap-view").classList.add("active");
      document.getElementById("tab-roadmap").classList.add("active");
    }
  }

  document.getElementById("tab-roadmap").addEventListener("click", () => switchView("roadmap"));
  document.getElementById("tab-gifts").addEventListener("click", () => switchView("gifts"));
  document.getElementById("enter-gifts-btn").addEventListener("click", () => switchView("gifts"));
  document.getElementById("close-modal-btn").addEventListener("click", () => {
    document.getElementById("timelock-modal").classList.add("hidden");
  });

  // --- 4. GIFTS, KEYCODES & VIDEO THEATER ---
  const player = document.getElementById("main-player");
  const playerBadge = document.getElementById("player-badge");
  const playerTitle = document.getElementById("player-title");
  const playerSubtitle = document.getElementById("player-subtitle");

  function loadVideoIntoTheater(badge, title, subtitle, src, cardId, autoplay = false) {
    playerBadge.textContent = badge;
    playerTitle.textContent = title;
    playerSubtitle.textContent = subtitle;
    player.src = src;
    if (autoplay) player.play().catch(() => {});

    document.querySelectorAll(".quest-card").forEach((c) => c.classList.remove("active-card"));
    const activeCard = document.getElementById(cardId);
    if (activeCard) activeCard.classList.add("active-card");
  }

  loadVideoIntoTheater(
    "PROLOGUE",
    SITE_CONFIG.introVideo.title,
    SITE_CONFIG.introVideo.subtitle,
    SITE_CONFIG.introVideo.src,
    "card-intro",
    false
  );

  document.querySelector('[data-type="intro"]').addEventListener("click", () => {
    loadVideoIntoTheater(
      "PROLOGUE",
      SITE_CONFIG.introVideo.title,
      SITE_CONFIG.introVideo.subtitle,
      SITE_CONFIG.introVideo.src,
      "card-intro",
      true
    );
  });

  function attemptGiftUnlock(id) {
    const gift = SITE_CONFIG.gifts.find((g) => g.id === id);
    const input = document.getElementById(`input-gift-${id}`);
    const err = document.getElementById(`err-gift-${id}`);

    if (input.value.trim().toUpperCase() === gift.keycode.trim().toUpperCase()) {
      state.unlockedGifts.push(id);
      saveState();
      renderGiftCards();
      loadVideoIntoTheater(gift.label.toUpperCase(), gift.videoTitle, "Unlocked", gift.videoSrc, `card-gift-${id}`, true);
    } else {
      err.textContent = "Wrong keycode — check inside the gift again.";
      const card = document.getElementById(`card-gift-${id}`);
      card.classList.remove("shake");
      void card.offsetWidth;
      card.classList.add("shake");
    }
  }

  function renderGiftCards() {
    const container = document.getElementById("gifts-list");
    container.innerHTML = "";

    SITE_CONFIG.gifts.forEach((gift) => {
      const isUnlocked = state.unlockedGifts.includes(gift.id);
      const card = document.createElement("div");
      card.className = `quest-card glass-card ${isUnlocked ? "unlocked" : ""}`;
      card.id = `card-gift-${gift.id}`;

      card.innerHTML = `
        <div class="card-top">
          <span class="step-num">${gift.label}</span>
          <span class="status-tag">${isUnlocked ? "Unlocked" : "Locked"}</span>
        </div>
        <h4>${isUnlocked ? gift.videoTitle : `Unlock ${gift.label}`}</h4>
        ${
          isUnlocked
            ? `<button class="watch-btn" data-gift-id="${gift.id}">▶ Watch ${gift.label} Video</button>`
            : `
              <p class="hint-text">${gift.hint}</p>
              <div class="input-row">
                <input type="text" id="input-gift-${gift.id}" placeholder="Keycode..." autocomplete="off" />
                <button class="unlock-btn" data-unlock-id="${gift.id}">Unlock</button>
              </div>
              <span class="error-msg" id="err-gift-${gift.id}"></span>
            `
        }
      `;

      container.appendChild(card);
    });

    container.querySelectorAll("[data-unlock-id]").forEach((btn) => {
      const id = Number(btn.dataset.unlockId);
      btn.addEventListener("click", () => attemptGiftUnlock(id));
      const input = document.getElementById(`input-gift-${id}`);
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") attemptGiftUnlock(id);
      });
    });

    container.querySelectorAll("[data-gift-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.giftId);
        const gift = SITE_CONFIG.gifts.find((g) => g.id === id);
        loadVideoIntoTheater(gift.label.toUpperCase(), gift.videoTitle, "", gift.videoSrc, `card-gift-${id}`, true);
      });
    });

    updateLetterCardUI();
    updateProgressUI();
  }

  // --- 5. LETTER & POST-LETTER VIDEO ---
  const letterCfg = SITE_CONFIG.letterSection;
  document.getElementById("letter-heading").textContent = letterCfg.title;
  document.getElementById("post-letter-prompt").textContent = letterCfg.postLetterPrompt;
  document.getElementById("modal-letter-title").textContent = letterCfg.title;
  document.getElementById("modal-letter-body").textContent = letterCfg.letterText;

  function updateLetterCardUI() {
    const allGiftsDone = state.unlockedGifts.length >= SITE_CONFIG.gifts.length;
    const readBtn = document.getElementById("read-letter-btn");
    const unlockArea = document.getElementById("letter-unlock-area");
    const watchFinalBtn = document.getElementById("watch-post-letter-btn");
    const statusTag = document.getElementById("letter-status");
    const card = document.getElementById("card-letter");

    if (allGiftsDone && letterCfg.showDigitalLetter) {
      readBtn.classList.remove("hidden");
    }

    if (state.postLetterUnlocked) {
      card.classList.add("unlocked");
      statusTag.textContent = "Unlocked";
      unlockArea.classList.add("hidden");
      watchFinalBtn.classList.remove("hidden");
    } else if (allGiftsDone) {
      statusTag.textContent = "Ready";
    }
  }

  document.getElementById("read-letter-btn").addEventListener("click", () => {
    document.getElementById("letter-modal").classList.remove("hidden");
  });
  document.getElementById("close-letter-modal").addEventListener("click", () => {
    document.getElementById("letter-modal").classList.add("hidden");
  });
  document.getElementById("done-reading-btn").addEventListener("click", () => {
    document.getElementById("letter-modal").classList.add("hidden");
    document.getElementById("letter-code-input").focus();
  });

  function attemptLetterUnlock() {
    const input = document.getElementById("letter-code-input");
    const err = document.getElementById("letter-error");

    if (input.value.trim().toUpperCase() === letterCfg.keycode.trim().toUpperCase()) {
      state.postLetterUnlocked = true;
      saveState();
      updateLetterCardUI();
      loadVideoIntoTheater("EPILOGUE", letterCfg.videoTitle, "Unlocked after reading the letter", letterCfg.videoSrc, "card-letter", true);
      launchFireworks(8000);
    } else {
      err.textContent = "Incorrect keycode — check the end of your letter.";
      const card = document.getElementById("card-letter");
      card.classList.remove("shake");
      void card.offsetWidth;
      card.classList.add("shake");
    }
  }

  document.getElementById("letter-unlock-btn").addEventListener("click", attemptLetterUnlock);
  document.getElementById("letter-code-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") attemptLetterUnlock();
  });

  document.getElementById("watch-post-letter-btn").addEventListener("click", () => {
    loadVideoIntoTheater("EPILOGUE", letterCfg.videoTitle, "", letterCfg.videoSrc, "card-letter", true);
  });

  function updateProgressUI() {
    const total = SITE_CONFIG.gifts.length + 1;
    const count = state.unlockedGifts.length + (state.postLetterUnlocked ? 1 : 0);
    document.getElementById("progress-counter").textContent = `${count} / ${total} Unlocked`;
  }

  document.getElementById("reset-progress-btn").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  });

  // --- 6. TWILIGHT CRIMSON, PLUM & SAPPHIRE FIREWORKS ---
  function launchFireworks(durationMs = 8000) {
    const canvas = document.getElementById("fireworks-canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#A61C3C", "#C42449", "#9D65C9", "#4B6CB7", "#F4EFEA"];
    const particles = [];
    const endTime = Date.now() + durationMs;

    function createBurst() {
      const x = Math.random() * canvas.width * 0.8 + canvas.width * 0.1;
      const y = Math.random() * canvas.height * 0.45 + canvas.height * 0.1;
      const color = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < 42; i++) {
        const angle = (Math.PI * 2 * i) / 42;
        const speed = Math.random() * 3.6 + 1.4;
        particles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          color
        });
      }
    }

    let frameId;
    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (Date.now() < endTime && Math.random() < 0.07) createBurst();

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.035;
        p.alpha -= 0.014;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (Date.now() < endTime || particles.length > 0) {
        frameId = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        cancelAnimationFrame(frameId);
      }
    }
    createBurst();
    animate();
  }

  // Boot
  loadRoadmap();
  renderGiftCards();
});