document.addEventListener("DOMContentLoaded", () => {
  const urlParams = new URLSearchParams(window.location.search);
  const isPreview = urlParams.get("preview") === "true";
  const isMidnightPreview = urlParams.get("midnight") === "true";

  const midnightTimestamp = new Date(SITE_CONFIG.schedule.midnightTime).getTime();

  // Persistent local state for Aya's envelope seal, alert status, sent reply & released wishes
  const STORAGE_KEY = "aya_nye_2027_keepsake";
  let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
    letterUnsealed: false,
    sealAlertSent: false,
    replies: [],
    wishes: []
  };
  if (!Array.isArray(state.replies)) state.replies = [];
  if (!Array.isArray(state.wishes)) state.wishes = [];

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function isMidnightReached() {
    return isPreview || isMidnightPreview || Date.now() >= midnightTimestamp;
  }

  // --- 0A. ZERO-FILE PROCEDURAL AMBIENT SOUNDTRACK (WEB AUDIO API) ---
  const AmbientSound = (() => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    let ctx = null;
    let masterGain = null;
    let echoInput = null;
    let isRunning = false;
    let chordStep = 0;

    // Warm twilight progression: Fmaj7 -> Em7 -> Dm9 -> Cmaj7
    const CHORDS = [
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 293.66],
      [146.83, 174.61, 220.0, 261.63, 329.63],
      [130.81, 196.0, 246.94, 329.63]
    ];

    const BELL_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5];

    function initGraph() {
      if (ctx || !AudioCtx) return;
      ctx = new AudioCtx();

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -20;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.02;
      compressor.release.value = 0.25;

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      const delay = ctx.createDelay(2.0);
      delay.delayTime.value = 0.44;

      const echoFilter = ctx.createBiquadFilter();
      echoFilter.type = "lowpass";
      echoFilter.frequency.value = 1350;

      const feedback = ctx.createGain();
      feedback.gain.value = 0.34;

      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.32;

      echoInput = ctx.createGain();
      echoInput.gain.value = 1;
      echoInput.connect(delay);
      delay.connect(echoFilter);
      echoFilter.connect(feedback);
      feedback.connect(delay);
      echoFilter.connect(wetGain);
      wetGain.connect(masterGain);

      // Subtle Tangier coastal night breeze layer
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const breezeFilter = ctx.createBiquadFilter();
      breezeFilter.type = "bandpass";
      breezeFilter.frequency.value = 310;
      breezeFilter.Q.value = 1.8;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.08;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 95;
      lfo.connect(lfoDepth);
      lfoDepth.connect(breezeFilter.frequency);

      const breezeGain = ctx.createGain();
      breezeGain.gain.value = 0.014;

      noise.connect(breezeFilter);
      breezeFilter.connect(breezeGain);
      breezeGain.connect(masterGain);

      noise.start();
      lfo.start();
    }

    function playFeltChord(freqs) {
      if (!ctx || ctx.state !== "running") return;
      const now = ctx.currentTime;
      const duration = 8.4;

      freqs.forEach((freq, idx) => {
        const voiceGain = ctx.createGain();
        const perNoteGain = 0.065 / Math.sqrt(freqs.length);
        voiceGain.gain.setValueAtTime(0.0001, now);
        voiceGain.gain.linearRampToValueAtTime(perNoteGain, now + 2.3);
        voiceGain.gain.setValueAtTime(perNoteGain, now + duration - 3.1);
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(480, now);
        filter.frequency.linearRampToValueAtTime(640, now + 3.0);
        filter.frequency.linearRampToValueAtTime(420, now + duration);

        const oscA = ctx.createOscillator();
        oscA.type = "sine";
        oscA.frequency.value = freq;
        oscA.detune.value = idx % 2 === 0 ? -4 : 4;

        const oscB = ctx.createOscillator();
        oscB.type = "triangle";
        oscB.frequency.value = freq;
        oscB.detune.value = idx % 2 === 0 ? 5 : -5;

        const subGain = ctx.createGain();
        subGain.gain.value = 0.35;

        oscA.connect(filter);
        oscB.connect(subGain);
        subGain.connect(filter);
        filter.connect(voiceGain);
        voiceGain.connect(masterGain);
        voiceGain.connect(echoInput);

        oscA.start(now);
        oscB.start(now);
        oscA.stop(now + duration + 0.05);
        oscB.stop(now + duration + 0.05);
      });
    }

    function pluckMusicBoxNote(freq, volume = 0.032) {
      if (!ctx || ctx.state !== "running") return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      const overtone = ctx.createOscillator();
      overtone.type = "sine";
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(volume * 0.22, now);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(volume, now + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

      osc.connect(env);
      overtone.connect(overtoneGain);
      overtoneGain.connect(env);
      env.connect(masterGain);
      env.connect(echoInput);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 2.7);
      overtone.stop(now + 2.7);
    }

    function startLoops() {
      if (isRunning) return;
      isRunning = true;

      playFeltChord(CHORDS[chordStep]);
      chordStep = (chordStep + 1) % CHORDS.length;

      setInterval(() => {
        if (document.hidden) return;
        playFeltChord(CHORDS[chordStep]);
        chordStep = (chordStep + 1) % CHORDS.length;
      }, 6800);

      setInterval(() => {
        if (document.hidden || Math.random() < 0.25) return;
        const note = BELL_NOTES[Math.floor(Math.random() * BELL_NOTES.length)];
        pluckMusicBoxNote(note, 0.026);
      }, 4200);
    }

    function unlockAndFadeIn() {
      initGraph();
      if (!ctx) return;

      const begin = () => {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
        masterGain.gain.exponentialRampToValueAtTime(0.16, now + 3.2);
        startLoops();
      };

      if (ctx.state === "suspended") {
        ctx.resume().then(begin).catch(() => {});
      } else if (ctx.state === "running") {
        begin();
      }
    }

    function playChimeSequence(notes, spacingSec = 0.14, volume = 0.045) {
      unlockAndFadeIn();
      if (!ctx) return;
      notes.forEach((freq, i) => {
        setTimeout(() => pluckMusicBoxNote(freq, volume), i * spacingSec * 1000);
      });
    }

    unlockAndFadeIn();
    const gestureEvents = ["pointerdown", "touchstart", "keydown", "click"];
    function onFirstGesture() {
      unlockAndFadeIn();
      if (ctx && ctx.state === "running") {
        gestureEvents.forEach((evt) =>
          window.removeEventListener(evt, onFirstGesture, true)
        );
      }
    }
    gestureEvents.forEach((evt) =>
      window.addEventListener(evt, onFirstGesture, { capture: true, passive: true })
    );

    document.addEventListener("visibilitychange", () => {
      if (!ctx || !masterGain || ctx.state !== "running") return;
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
      if (document.hidden) {
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);
      } else {
        masterGain.gain.exponentialRampToValueAtTime(0.16, now + 1.8);
      }
    });

    return {
      playSealChime: () => playChimeSequence([523.25, 659.25, 783.99, 987.77, 1174.66], 0.12, 0.05),
      playLanternChime: () => playChimeSequence([783.99, 1174.66], 0.18, 0.045),
      playMidnightChime: () => playChimeSequence([523.25, 783.99, 987.77, 1318.51], 0.22, 0.05)
    };
  })();

  // --- 0B. TANGIER LUNAR PHASE CALCULATOR & ANIMATED CANVAS ---
  const TangierMoon = (() => {
    const SYNODIC_MONTH = 29.530588853;
    const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

    const canvas = document.getElementById("tangier-moon-canvas");
    const ctx = canvas.getContext("2d");
    const dockEl = document.getElementById("tangier-moon-dock");
    const dateLabelEl = document.getElementById("moon-date-label");
    const phaseNameEl = document.getElementById("moon-phase-name");
    const illumLabelEl = document.getElementById("moon-illum-label");

    let currentPhase = 0.5;
    let targetPhase = 0.5;
    let activeTimestamp = null;
    let shiftTimeout = null;

    function getLunarInfo(dateMs) {
      const daysSince = (dateMs - KNOWN_NEW_MOON_MS) / 86400000;
      const normalized = ((daysSince % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
      const fraction = normalized / SYNODIC_MONTH;
      const illumination = 0.5 * (1 - Math.cos(2 * Math.PI * fraction));

      let name = "Full Moon";
      if (fraction < 0.035 || fraction >= 0.965) name = "New Moon";
      else if (fraction < 0.215) name = "Waxing Crescent";
      else if (fraction < 0.285) name = "First Quarter";
      else if (fraction < 0.465) name = "Waxing Gibbous";
      else if (fraction < 0.535) name = "Full Moon";
      else if (fraction < 0.715) name = "Waning Gibbous";
      else if (fraction < 0.785) name = "Last Quarter";
      else name = "Waning Crescent";

      return { fraction, illumination, name };
    }

    function drawMoon(phase) {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const r = 38;

      ctx.clearRect(0, 0, w, h);

      const illum = 0.5 * (1 - Math.cos(2 * Math.PI * phase));

      const halo = ctx.createRadialGradient(cx, cy, r * 0.75, cx, cy, r * 1.55);
      halo.addColorStop(0, `rgba(244, 239, 234, ${0.12 + illum * 0.24})`);
      halo.addColorStop(0.55, `rgba(245, 185, 113, ${0.04 + illum * 0.1})`);
      halo.addColorStop(1, "rgba(11, 14, 23, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.55, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = "#161224";
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      const surfaceGrad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r * 1.15);
      surfaceGrad.addColorStop(0, "#FFFDF9");
      surfaceGrad.addColorStop(0.65, "#F4EFEA");
      surfaceGrad.addColorStop(1, "#D8CFC4");

      const isWaxing = phase <= 0.5;
      const terminatorRx = Math.abs(Math.cos(2 * Math.PI * phase)) * r;
      const isGibbous = phase > 0.25 && phase < 0.75;

      ctx.fillStyle = surfaceGrad;
      ctx.beginPath();
      if (isWaxing) {
        ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false);
        ctx.ellipse(cx, cy, terminatorRx, r, 0, Math.PI / 2, -Math.PI / 2, !isGibbous);
      } else {
        ctx.arc(cx, cy, r, Math.PI / 2, -Math.PI / 2, false);
        ctx.ellipse(cx, cy, terminatorRx, r, 0, -Math.PI / 2, Math.PI / 2, !isGibbous);
      }
      ctx.closePath();
      ctx.fill();

      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = "rgba(182, 170, 162, 0.24)";
      const craters = [
        [-10, -8, 12],
        [7, -14, 9],
        [-4, 10, 14],
        [14, 6, 8],
        [-16, 4, 7]
      ];
      craters.forEach(([ox, oy, cr]) => {
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, cr, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();

      ctx.strokeStyle = "rgba(244, 239, 234, 0.26)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    function animateMoon() {
      const delta = ((targetPhase - currentPhase + 1.5) % 1) - 0.5;
      if (Math.abs(delta) > 0.0005) {
        currentPhase = (currentPhase + delta * 0.1 + 1) % 1;
      } else {
        currentPhase = targetPhase;
      }
      drawMoon(currentPhase);
      requestAnimationFrame(animateMoon);
    }

    function setDate(dateMs, formattedDateLabel, immediate = false) {
      if (activeTimestamp === dateMs && !immediate) return;
      activeTimestamp = dateMs;

      const info = getLunarInfo(dateMs);
      targetPhase = info.fraction;
      if (immediate) currentPhase = info.fraction;

      dateLabelEl.textContent = formattedDateLabel;
      phaseNameEl.textContent = info.name;
      illumLabelEl.textContent = `${Math.round(info.illumination * 100)}% Illuminated`;

      dockEl.classList.add("is-shifting");
      clearTimeout(shiftTimeout);
      shiftTimeout = setTimeout(() => dockEl.classList.remove("is-shifting"), 450);
    }

    const initialPhoto = SITE_CONFIG.selectedPhotos?.[0];
    const initialMs = initialPhoto?.fallbackDate
      ? new Date(initialPhoto.fallbackDate).getTime()
      : Date.UTC(2026, 8, 26);
    const initialLabel = new Date(initialMs).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    });
    setDate(initialMs, initialLabel, true);
    animateMoon();

    return { setDate };
  })();

  function syncMoonToScroll() {
    const roadmapView = document.getElementById("roadmap-view");
    if (!roadmapView.classList.contains("active")) return;

    const candidates = document.querySelectorAll("[data-moon-timestamp]");
    if (!candidates.length) return;

    const focusY = window.innerHeight * 0.48;
    let closestEl = null;
    let minDistance = Infinity;

    candidates.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const centerY = rect.top + rect.height / 2;
      const dist = Math.abs(centerY - focusY);
      if (dist < minDistance) {
        minDistance = dist;
        closestEl = el;
      }
    });

    if (closestEl) {
      candidates.forEach((el) => el.classList.remove("is-active-moon-date"));
      closestEl.classList.add("is-active-moon-date");

      const ts = Number(closestEl.dataset.moonTimestamp);
      const label = closestEl.dataset.moonLabel;
      if (!Number.isNaN(ts) && label) {
        TangierMoon.setDate(ts, label);
      }
    }
  }

  window.addEventListener("scroll", syncMoonToScroll, { passive: true });
  window.addEventListener("resize", syncMoonToScroll, { passive: true });

  const midnightMilestoneEl = document.getElementById("roadmap-midnight-milestone");
  if (midnightMilestoneEl) {
    midnightMilestoneEl.dataset.moonTimestamp = String(midnightTimestamp);
    midnightMilestoneEl.dataset.moonLabel = "January 1, 2027 • 00:00";
  }

  // --- 0C. GENTLE SCROLL FADE-IN OBSERVER ---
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

  // --- 1. MIDNIGHT COUNTDOWN, FULLSCREEN TOAST & FIREWORKS ---
  let midnightCelebrated = false;

  function updateTimers() {
    const now = Date.now();
    const labelEl = document.getElementById("countdown-label");
    const timerEl = document.getElementById("countdown-timer");
    const modalTimerEl = document.getElementById("modal-timer");
    const lockIcon = document.getElementById("letter-lock-icon");
    const timelockModal = document.getElementById("timelock-modal");
    const midnightToastModal = document.getElementById("midnight-toast-modal");

    if (!isMidnightPreview && now < midnightTimestamp) {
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
        launchFireworks(16000);
        AmbientSound.playMidnightChime();

        if (timelockModal && !timelockModal.classList.contains("hidden")) {
          timelockModal.classList.add("hidden");
        }
        if (midnightToastModal) {
          midnightToastModal.classList.remove("hidden");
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

  const midnightToastModal = document.getElementById("midnight-toast-modal");
  document.getElementById("toast-open-letter-btn").addEventListener("click", () => {
    midnightToastModal.classList.add("hidden");
    switchView("letter");
  });
  document.getElementById("toast-explore-archive-btn").addEventListener("click", () => {
    midnightToastModal.classList.add("hidden");
  });
  document.getElementById("close-midnight-toast").addEventListener("click", () => {
    midnightToastModal.classList.add("hidden");
  });
  midnightToastModal.addEventListener("click", (e) => {
    if (e.target === midnightToastModal) midnightToastModal.classList.add("hidden");
  });

  // --- 2. LOAD CURATED 7 FILM PRINTS FROM OUR-MAP REPO ---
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
      card.dataset.moonTimestamp = String(photo.dateObj.getTime());
      card.dataset.moonLabel = photo.formattedDate;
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

    if (processed.length > 0) {
      TangierMoon.setDate(processed[0].dateObj.getTime(), processed[0].formattedDate, true);
      syncMoonToScroll();
    }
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
    activeTimelineItem = itemEl;
    activePrintEl = printEl;
    timelineEl.classList.add("has-focused");
    itemEl.classList.add("is-selected-item");
    printEl.classList.add("is-launching");

    const rect = printEl.getBoundingClientRect();
    const originX = rect.left + rect.width / 2 - window.innerWidth / 2;
    const originY = rect.top + rect.height / 2 - window.innerHeight / 2;
    const originScale = Math.min(rect.width / 420, 0.82);

    document.getElementById("zoom-img").src = photo.displayUrl;
    document.getElementById("zoom-date").textContent = photo.formattedDate;
    document.getElementById("zoom-caption").textContent = photo.caption || "";
    document.getElementById("zoom-frame-label").textContent = `ARCHIVE • ${frameNum}`;

    document.getElementById("zoom-back-date").textContent = photo.formattedDate;
    document.getElementById("zoom-back-frame").textContent = `NO. ${frameNum}`;
    document.getElementById("zoom-back-note").textContent =
      photo.backNote || photo.caption || "Another favorite moment from our 2026 story.";

    rotY = -16;
    rotX = 4;
    applyCardTransform(false);

    stage3d.style.setProperty("--origin-x", `${originX}px`);
    stage3d.style.setProperty("--origin-y", `${originY}px`);
    stage3d.style.setProperty("--origin-scale", `${originScale}`);
    stage3d.classList.add("is-entering");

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
    if (viewName === "letter" && !isMidnightReached()) {
      document.getElementById("timelock-modal").classList.remove("hidden");
      return;
    }

    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));

    if (viewName === "letter") {
      document.getElementById("letter-view").classList.add("active");
      document.getElementById("tab-letter").classList.add("active");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      document.getElementById("roadmap-view").classList.add("active");
      document.getElementById("tab-roadmap").classList.add("active");
      window.scrollTo({ top: 0, behavior: "smooth" });
      syncMoonToScroll();
    }
  }

  document.getElementById("tab-roadmap").addEventListener("click", () => switchView("roadmap"));
  document.getElementById("tab-letter").addEventListener("click", () => switchView("letter"));
  document.getElementById("enter-letter-btn").addEventListener("click", () => switchView("letter"));
  document.getElementById("close-modal-btn").addEventListener("click", () => {
    document.getElementById("timelock-modal").classList.add("hidden");
  });

  // --- 4. REMOTE DELIVERY HELPER (WEB3FORMS) ---
  async function sendToInbox(subject, messageBody) {
    const key = SITE_CONFIG.delivery?.web3formsKey;
    if (!key || key === "YOUR_WEB3FORMS_ACCESS_KEY") {
      console.info(`[Saved Locally — Add Web3Forms key in config.js]\n${subject}\n\n${messageBody}`);
      return true;
    }

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          access_key: key,
          subject,
          from_name: `${SITE_CONFIG.delivery.senderName || "Aya"} (2026–2027 Keepsake)`,
          message: messageBody
        })
      });
      return res.ok;
    } catch (err) {
      console.warn("Delivery request failed:", err);
      return false;
    }
  }

  // --- 5. BREAKABLE CRIMSON WAX SEAL, SILENT ALERT & INK-FADE LETTER ---
  const letterCfg = SITE_CONFIG.letter;
  document.getElementById("letter-eyebrow").textContent = letterCfg.eyebrow;
  document.getElementById("letter-title").textContent = letterCfg.title;
  document.getElementById("letter-salutation").textContent = letterCfg.salutation;
  document.getElementById("letter-signoff").textContent = letterCfg.signOff;

  const letterBodyEl = document.getElementById("letter-body");
  letterBodyEl.innerHTML = "";
  const paragraphs = letterCfg.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  paragraphs.forEach((paraText) => {
    const p = document.createElement("p");
    p.className = "letter-paragraph ink-segment";
    p.textContent = paraText;
    letterBodyEl.appendChild(p);
  });

  const envelopeStage = document.getElementById("envelope-wrapper");
  const waxSealBtn = document.getElementById("wax-seal-btn");
  const stationeryCard = document.getElementById("stationery-card");
  const saveLetterCardBtn = document.getElementById("save-letter-card-btn");
  const resealBtn = document.getElementById("reseal-letter-btn");
  const inkSkipHint = document.getElementById("ink-skip-hint");
  let isBreakingSeal = false;
  let inkTimers = [];

  function clearInkTimers() {
    inkTimers.forEach((id) => clearTimeout(id));
    inkTimers = [];
  }

  function revealAllInkImmediately() {
    clearInkTimers();
    stationeryCard.querySelectorAll(".ink-segment").forEach((seg) => {
      seg.classList.add("is-ink-visible");
    });
    if (inkSkipHint) inkSkipHint.classList.add("hidden");
  }

  function startInkFadeReveal() {
    clearInkTimers();
    const segments = Array.from(stationeryCard.querySelectorAll(".ink-segment"));
    segments.forEach((seg) => seg.classList.remove("is-ink-visible"));

    if (segments.length > 1 && inkSkipHint) {
      inkSkipHint.classList.remove("hidden");
    }

    segments.forEach((seg, idx) => {
      const delay = 260 + idx * 720;
      const timerId = setTimeout(() => {
        seg.classList.add("is-ink-visible");
        if (idx === segments.length - 1 && inkSkipHint) {
          inkSkipHint.classList.add("hidden");
        }
      }, delay);
      inkTimers.push(timerId);
    });
  }

  stationeryCard.addEventListener("click", (e) => {
    if (e.target.closest(".stationery-actions")) return;
    revealAllInkImmediately();
  });

  function syncEnvelopeState() {
    if (state.letterUnsealed) {
      envelopeStage.classList.add("hidden");
      stationeryCard.classList.remove("hidden");
      revealAllInkImmediately();
    } else {
      clearInkTimers();
      envelopeStage.classList.remove("hidden", "is-breaking", "is-fading-out");
      waxSealBtn.classList.remove("is-cracking");
      stationeryCard.classList.add("hidden");
      stationeryCard.classList.remove("is-unfolding");
      stationeryCard.querySelectorAll(".ink-segment").forEach((seg) => {
        seg.classList.remove("is-ink-visible");
      });
    }
  }

  function spawnSealSparks(x, y) {
    const canvas = document.getElementById("fireworks-canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const sparkColors = ["#C42449", "#A61C3C", "#F5B971", "#F4EFEA"];
    const sparks = Array.from({ length: 34 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4.5 + 1.4;
      return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        alpha: 1,
        size: Math.random() * 2.6 + 1.4,
        color: sparkColors[Math.floor(Math.random() * sparkColors.length)]
      };
    });

    function animateSparks() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      sparks.forEach((s) => {
        if (s.alpha <= 0) return;
        alive = true;
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.08;
        s.alpha -= 0.022;
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (alive) {
        requestAnimationFrame(animateSparks);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    animateSparks();
  }

  waxSealBtn.addEventListener("click", () => {
    if (isBreakingSeal) return;
    isBreakingSeal = true;

    const sealRect = waxSealBtn.getBoundingClientRect();
    const centerX = sealRect.left + sealRect.width / 2;
    const centerY = sealRect.top + sealRect.height / 2;

    waxSealBtn.classList.add("is-cracking");
    AmbientSound.playSealChime();

    if (!state.sealAlertSent) {
      state.sealAlertSent = true;
      saveState();
      const sender = SITE_CONFIG.delivery?.senderName || "Aya";
      const openedAt = new Date();
      const readableTime = openedAt.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
      sendToInbox(
        `✦ ${sender} just broke the wax seal on her 2027 letter`,
        `${sender} cracked open the crimson wax seal on your 2027 letter at ${readableTime} (${openedAt.toISOString()}).`
      );
    }

    setTimeout(() => {
      envelopeStage.classList.add("is-breaking");
      spawnSealSparks(centerX, centerY);
    }, 200);

    setTimeout(() => {
      envelopeStage.classList.add("is-fading-out");
    }, 680);

    setTimeout(() => {
      state.letterUnsealed = true;
      saveState();
      envelopeStage.classList.add("hidden");
      envelopeStage.classList.remove("is-breaking", "is-fading-out");
      waxSealBtn.classList.remove("is-cracking");
      stationeryCard.classList.remove("hidden");
      stationeryCard.classList.add("is-unfolding");
      startInkFadeReveal();
      isBreakingSeal = false;
    }, 1050);
  });

  resealBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    state.letterUnsealed = false;
    saveState();
    syncEnvelopeState();
  });

  // --- 5B. SAVE LETTER KEEPSAKE CARD TO CAMERA ROLL / PNG ---
  function wrapCanvasParagraphs(ctx, text, maxWidth) {
    const rawBlocks = text.split(/\n{2,}/);
    const wrappedBlocks = [];

    rawBlocks.forEach((block) => {
      const lines = [];
      const manualLines = block.split("\n");

      manualLines.forEach((manualLine) => {
        const words = manualLine.trim().split(/\s+/).filter(Boolean);
        if (!words.length) {
          lines.push("");
          return;
        }
        let current = words[0];
        for (let i = 1; i < words.length; i++) {
          const candidate = `${current} ${words[i]}`;
          if (ctx.measureText(candidate).width <= maxWidth) {
            current = candidate;
          } else {
            lines.push(current);
            current = words[i];
          }
        }
        lines.push(current);
      });

      wrappedBlocks.push(lines);
    });

    return wrappedBlocks;
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  async function renderLetterKeepsakeBlob() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const W = 1080;
    const outerPad = 64;
    const cardX = outerPad;
    const cardW = W - outerPad * 2;
    const innerPadX = 88;
    const contentW = cardW - innerPadX * 2;

    const measureCanvas = document.createElement("canvas");
    const mCtx = measureCanvas.getContext("2d");

    mCtx.font = "600 54px 'Cormorant Garamond', Georgia, serif";
    const titleLines = wrapCanvasParagraphs(mCtx, letterCfg.title, contentW).flat();

    mCtx.font = "400 33px 'Cormorant Garamond', Georgia, serif";
    const bodyBlocks = wrapCanvasParagraphs(mCtx, letterCfg.body, contentW);

    const signoffLines = letterCfg.signOff
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const titleLineH = 64;
    const bodyLineH = 50;
    const paraGap = 28;
    const signoffLineH = 48;

    const totalBodyLines = bodyBlocks.reduce((sum, lines) => sum + lines.length, 0);
    const bodyHeight =
      totalBodyLines * bodyLineH + Math.max(0, bodyBlocks.length - 1) * paraGap;

    const calculatedCardH =
      115 + // top seal & spacing
      46 + // eyebrow
      titleLines.length * titleLineH +
      64 + // editorial divider
      68 + // salutation
      42 + // top rule padding
      bodyHeight +
      46 + // bottom rule padding
      signoffLines.length * signoffLineH +
      115; // bottom emblem & padding

    const cardH = Math.max(1320, calculatedCardH);
    const H = cardH + outerPad * 2;

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // 1. Midnight Blue Base & Twilight Ambient Washes
    ctx.fillStyle = "#0B0E17";
    ctx.fillRect(0, 0, W, H);

    const topGlow = ctx.createRadialGradient(180, 180, 20, 180, 180, 620);
    topGlow.addColorStop(0, "rgba(38, 60, 122, 0.45)");
    topGlow.addColorStop(1, "rgba(11, 14, 23, 0)");
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, H);

    const midGlow = ctx.createRadialGradient(W - 140, H * 0.46, 20, W - 140, H * 0.46, 580);
    midGlow.addColorStop(0, "rgba(98, 48, 138, 0.34)");
    midGlow.addColorStop(1, "rgba(11, 14, 23, 0)");
    ctx.fillStyle = midGlow;
    ctx.fillRect(0, 0, W, H);

    const lowGlow = ctx.createRadialGradient(260, H - 220, 20, 260, H - 220, 560);
    lowGlow.addColorStop(0, "rgba(166, 28, 60, 0.28)");
    lowGlow.addColorStop(1, "rgba(11, 14, 23, 0)");
    ctx.fillStyle = lowGlow;
    ctx.fillRect(0, 0, W, H);

    // 2. Velvet-Plum Stationery Card
    const cardY = outerPad;
    const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    cardGrad.addColorStop(0, "rgba(34, 24, 48, 0.94)");
    cardGrad.addColorStop(1, "rgba(21, 15, 32, 0.97)");

    ctx.save();
    ctx.shadowColor = "rgba(4, 6, 14, 0.72)";
    ctx.shadowBlur = 45;
    ctx.shadowOffsetY = 18;
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 32);
    ctx.fillStyle = cardGrad;
    ctx.fill();
    ctx.restore();

    // Outer & inner hairline frames
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 32);
    ctx.strokeStyle = "rgba(186, 148, 230, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    drawRoundedRectPath(ctx, cardX + 18, cardY + 18, cardW - 36, cardH - 36, 22);
    ctx.strokeStyle = "rgba(166, 28, 60, 0.34)";
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // 3. Top Crimson Wax Crest
    const centerX = W / 2;
    let cursorY = cardY + 86;

    const sealGrad = ctx.createRadialGradient(centerX - 10, cursorY - 10, 4, centerX, cursorY, 34);
    sealGrad.addColorStop(0, "#D12C53");
    sealGrad.addColorStop(0.65, "#A61C3C");
    sealGrad.addColorStop(1, "#680E23");

    ctx.beginPath();
    ctx.arc(centerX, cursorY, 32, 0, Math.PI * 2);
    ctx.fillStyle = sealGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(centerX, cursorY, 24, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(244, 239, 234, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = "#F4EFEA";
    ctx.font = "700 15px 'Cormorant Garamond', Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("2027", centerX, cursorY + 1);

    // 4. Eyebrow & Title
    cursorY += 68;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#C42449";
    ctx.font = "600 16px 'Plus Jakarta Sans', sans-serif";
    const spacedEyebrow = letterCfg.eyebrow.toUpperCase().split("").join(" ");
    ctx.fillText(spacedEyebrow, centerX, cursorY);

    cursorY += 58;
    ctx.fillStyle = "#F4EFEA";
    ctx.font = "600 54px 'Cormorant Garamond', Georgia, serif";
    titleLines.forEach((line) => {
      ctx.fillText(line, centerX, cursorY);
      cursorY += titleLineH;
    });

    // 5. Editorial Divider
    cursorY += 6;
    ctx.strokeStyle = "rgba(186, 148, 230, 0.38)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(centerX - 135, cursorY - 6);
    ctx.lineTo(centerX - 24, cursorY - 6);
    ctx.moveTo(centerX + 24, cursorY - 6);
    ctx.lineTo(centerX + 135, cursorY - 6);
    ctx.stroke();

    ctx.fillStyle = "#C42449";
    ctx.font = "600 18px 'Cormorant Garamond', Georgia, serif";
    ctx.fillText("✦", centerX, cursorY);

    // 6. Salutation
    const leftX = cardX + innerPadX;
    const rightX = cardX + cardW - innerPadX;
    cursorY += 66;
    ctx.textAlign = "left";
    ctx.fillStyle = "#F4EFEA";
    ctx.font = "italic 600 37px 'Cormorant Garamond', Georgia, serif";
    ctx.fillText(letterCfg.salutation, leftX, cursorY);

    // Top Rule
    cursorY += 32;
    ctx.strokeStyle = "rgba(168, 128, 214, 0.28)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(leftX, cursorY);
    ctx.lineTo(rightX, cursorY);
    ctx.stroke();

    // 7. Letter Body Paragraphs
    cursorY += 52;
    ctx.fillStyle = "rgba(244, 239, 234, 0.96)";
    ctx.font = "400 33px 'Cormorant Garamond', Georgia, serif";

    bodyBlocks.forEach((lines, bIdx) => {
      lines.forEach((line) => {
        if (line) {
          ctx.fillText(line, leftX, cursorY);
        }
        cursorY += bodyLineH;
      });
      if (bIdx < bodyBlocks.length - 1) {
        cursorY += paraGap;
      }
    });

    // Bottom Rule
    cursorY += 6;
    ctx.strokeStyle = "rgba(168, 128, 214, 0.28)";
    ctx.beginPath();
    ctx.moveTo(leftX, cursorY);
    ctx.lineTo(rightX, cursorY);
    ctx.stroke();

    // 8. Sign-Off
    cursorY += 54;
    ctx.textAlign = "right";
    ctx.fillStyle = "#D9385E";
    ctx.font = "italic 600 36px 'Cormorant Garamond', Georgia, serif";
    signoffLines.forEach((line) => {
      ctx.fillText(line, rightX, cursorY);
      cursorY += signoffLineH;
    });

    // 9. Keepsake Footer Stamp
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(244, 239, 234, 0.45)";
    ctx.font = "600 14px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("2026 & 2027  •  TANGIER KEEPSAKE", centerX, cardY + cardH - 42);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  saveLetterCardBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (saveLetterCardBtn.disabled) return;

    saveLetterCardBtn.disabled = true;
    saveLetterCardBtn.textContent = "Rendering...";

    try {
      const blob = await renderLetterKeepsakeBlob();
      if (!blob) throw new Error("Could not generate image blob");

      const filename = "2027-Letter-For-Aya.png";
      const file = new File([blob], filename, { type: "image/png" });
      const isMobileDevice = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

      if (isMobileDevice && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: letterCfg.title || "A Letter for 2027"
          });
        } catch (shareErr) {
          if (shareErr.name !== "AbortError") {
            triggerBlobDownload(blob, filename);
          }
        }
      } else {
        triggerBlobDownload(blob, filename);
      }

      AmbientSound.playLanternChime();
      saveLetterCardBtn.textContent = "Saved ✦";
    } catch (err) {
      console.warn("Save card failed:", err);
      saveLetterCardBtn.textContent = "↓ Save Card";
    } finally {
      setTimeout(() => {
        saveLetterCardBtn.disabled = false;
        saveLetterCardBtn.textContent = "↓ Save Card";
      }, 2200);
    }
  });

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  // --- 6. AYA'S REPLY LETTER CONTROLLER ---
  const replyForm = document.getElementById("reply-form");
  const replyInput = document.getElementById("reply-input");
  const replyCharCount = document.getElementById("reply-char-count");
  const replyStatus = document.getElementById("reply-status");
  const sendReplyBtn = document.getElementById("send-reply-btn");
  const replySentBox = document.getElementById("reply-sent-box");
  const sentReplyPreview = document.getElementById("sent-reply-preview");
  const replySavedBadge = document.getElementById("reply-saved-badge");

  const recipientName = SITE_CONFIG.delivery?.recipientName || "Siraje";
  document.getElementById("reply-card-heading").textContent = `Write a Letter Back to ${recipientName}`;
  sendReplyBtn.textContent = `Send Letter to ${recipientName} ✉`;

  replyInput.addEventListener("input", () => {
    replyCharCount.textContent = `${replyInput.value.length} / 4000`;
    replyStatus.textContent = "";
  });

  function renderSavedReplyUI() {
    if (!state.replies.length) return;
    const latest = state.replies[state.replies.length - 1];
    replySavedBadge.classList.remove("hidden");
    replyForm.classList.add("hidden");
    sentReplyPreview.textContent = latest.text;
    replySentBox.classList.remove("hidden");
  }

  replyForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = replyInput.value.trim();
    if (!text) {
      replyStatus.textContent = "Write a few words before sending.";
      replyForm.classList.remove("shake");
      void replyForm.offsetWidth;
      replyForm.classList.add("shake");
      return;
    }

    sendReplyBtn.disabled = true;
    sendReplyBtn.textContent = "Sending Letter...";

    const timestamp = new Date().toISOString();
    const sender = SITE_CONFIG.delivery?.senderName || "Aya";

    await sendToInbox(
      `✉ New 2027 Reply Letter from ${sender}`,
      `Sent at: ${timestamp}\n\n${text}`
    );

    state.replies.push({ text, timestamp });
    saveState();

    replyInput.value = "";
    replyCharCount.textContent = "0 / 4000";
    sendReplyBtn.disabled = false;
    sendReplyBtn.textContent = `Send Letter to ${recipientName} ✉`;
    renderSavedReplyUI();
  });

  document.getElementById("write-another-reply-btn").addEventListener("click", () => {
    replySentBox.classList.add("hidden");
    replyForm.classList.remove("hidden");
    replyInput.focus();
  });

  // --- 7. WISH LANTERN CONTROLLER & FLOATING SKY CANVAS ---
  const wishInput = document.getElementById("wish-input");
  const wishCharCount = document.getElementById("wish-char-count");
  const wishStatus = document.getElementById("wish-status");
  const releaseBtn = document.getElementById("release-lantern-btn");
  const lanternCountBadge = document.getElementById("lantern-count-badge");

  wishInput.addEventListener("input", () => {
    wishCharCount.textContent = `${wishInput.value.length} / 320`;
    wishStatus.textContent = "";
  });

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderSkyArchive() {
    const archiveBox = document.getElementById("sky-archive-box");
    const listEl = document.getElementById("sky-lantern-list");

    if (!state.wishes.length) {
      archiveBox.classList.add("hidden");
      return;
    }

    lanternCountBadge.classList.remove("hidden");
    lanternCountBadge.textContent = `${state.wishes.length} Lit`;
    archiveBox.classList.remove("hidden");
    listEl.innerHTML = "";

    [...state.wishes].reverse().forEach((item) => {
      const row = document.createElement("div");
      row.className = "sky-lantern-item";
      row.innerHTML = `
        <p>“${escapeHtml(item.text)}”</p>
        <span>✦ ${item.timeLabel}</span>
      `;
      listEl.appendChild(row);
    });
  }

  releaseBtn.addEventListener("click", async () => {
    const text = wishInput.value.trim();
    if (!text) {
      wishStatus.textContent = "Write a wish before lighting your lantern.";
      const composer = document.getElementById("lantern-composer");
      composer.classList.remove("shake");
      void composer.offsetWidth;
      composer.classList.add("shake");
      return;
    }

    releaseBtn.disabled = true;
    releaseBtn.textContent = "Lighting Lantern...";

    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const fullTimestamp = now.toISOString();
    const sender = SITE_CONFIG.delivery?.senderName || "Aya";

    state.wishes.push({ text, timeLabel, fullTimestamp });
    saveState();
    spawnSkyLantern(text, true);
    AmbientSound.playLanternChime();
    renderSkyArchive();

    await sendToInbox(
      `✦ New 2027 Wish Lantern from ${sender}`,
      `Released at: ${fullTimestamp}\n\n2027 Wish:\n“${text}”`
    );

    wishInput.value = "";
    wishCharCount.textContent = "0 / 320";
    wishStatus.textContent = "Your lantern is rising into 2027 ✦";
    releaseBtn.disabled = false;
    releaseBtn.textContent = "Light & Release Lantern ✦";
  });

  const skyLanterns = [];
  function spawnSkyLantern(text = "", freshRelease = false) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    skyLanterns.push({
      x: freshRelease ? w * 0.5 + (Math.random() - 0.5) * 140 : Math.random() * w,
      y: freshRelease ? h * 0.78 : Math.random() * h,
      vy: freshRelease ? 1.2 : 0.35 + Math.random() * 0.35,
      scale: freshRelease ? 1.15 : 0.6 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      swaySpeed: 0.008 + Math.random() * 0.008,
      label: text.length > 34 ? text.slice(0, 34) + "…" : text
    });
  }

  function initLanternCanvas() {
    const canvas = document.getElementById("lanterns-canvas");
    const ctx = canvas.getContext("2d");

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    state.wishes.forEach((w) => spawnSkyLantern(w.text, false));

    function drawLantern(l) {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.scale(l.scale, l.scale);

      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 68);
      halo.addColorStop(0, "rgba(245, 185, 113, 0.32)");
      halo.addColorStop(0.5, "rgba(166, 28, 60, 0.14)");
      halo.addColorStop(1, "rgba(11, 14, 23, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.fill();

      const bodyGrad = ctx.createLinearGradient(0, -24, 0, 22);
      bodyGrad.addColorStop(0, "rgba(244, 239, 234, 0.88)");
      bodyGrad.addColorStop(0.65, "rgba(245, 185, 113, 0.86)");
      bodyGrad.addColorStop(1, "rgba(166, 28, 60, 0.82)");

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-11, -24);
      ctx.quadraticCurveTo(-18, -4, -10, 22);
      ctx.lineTo(10, 22);
      ctx.quadraticCurveTo(18, -4, 11, -24);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#FFFDF9";
      ctx.beginPath();
      ctx.arc(0, 13, 4.5, 0, Math.PI * 2);
      ctx.fill();

      if (l.label) {
        ctx.font = "italic 13px 'Cormorant Garamond', serif";
        ctx.fillStyle = "rgba(244, 239, 234, 0.65)";
        ctx.textAlign = "center";
        ctx.fillText(l.label, 0, 40);
      }

      ctx.restore();
    }

    function loop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      skyLanterns.forEach((l) => {
        l.phase += l.swaySpeed;
        l.x += Math.sin(l.phase) * 0.45;
        l.y -= l.vy;
        if (l.vy > 0.48) l.vy *= 0.992;

        if (l.y < -80) {
          l.y = canvas.height + 70;
          l.x = Math.random() * canvas.width;
        }
        drawLantern(l);
      });

      requestAnimationFrame(loop);
    }

    loop();
  }

  // --- 8. TWILIGHT CRIMSON, PLUM & SAPPHIRE FIREWORKS ---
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
  syncEnvelopeState();
  initLanternCanvas();
  renderSavedReplyUI();
  renderSkyArchive();
  loadRoadmap();
});