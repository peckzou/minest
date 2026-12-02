/* Magic Type Workshop — Procedural Multi-Stage Mechanical Transformation Sound Engine (type3d/diorama-sfx.js)
   Pure WebAudio synthesis (zero external audio files or URLs).
   Choreographed for the ~2.5s multi-stage Pop-Up Mecha-Industrial Transformation:
     1. playClampRelease()       — pneumatic air-valve hiss + 4 corner brass clamp-dogs snapping open
     2. playFoldRetract()        — servo whine down + triple ratchet clicks as wings & gantry fold in
     3. playGearDrive(up)        — meshed brass spur-gear teeth pulse train + low bearing rumble during deck flip
     4. playDeckSlam(intensity)  — heavy cast-iron anvil impact + brass stop ring + spring settle
     5. playSubAssemblyPop(st)   — distinct mechanical sounds for scissor-table, left/right wing towers, gantry & front props
     6. playToolheadLock()       — high-speed turret indexing spin + hardened collet KA-CHUNK + precision chime
     7. playCardPressStamp()     — eccentric toggle-press flywheel thump + heated foil hiss
     8. playSwitchClick()        — crisp tactile brass toggle click */

export function createWorkshopSfx(storageKey = 'mtw.sfx.v1') {
  let ctx = null;
  let noiseBuf = null;
  let enabled = true;
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved === '0') enabled = false;
  } catch (_) { /* ignore storage restrictions */ }

  function ensure() {
    if (!enabled) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try { ctx = new AC(); } catch (_) { return null; }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!noiseBuf && ctx) {
      const len = Math.floor(ctx.sampleRate * 0.6);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function metallicPing(ac, t0, freq, dur, gainVal, ratio = 2.74) {
    const osc = ac.createOscillator();
    const mod = ac.createOscillator();
    const modG = ac.createGain();
    const g = ac.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(45, freq * 0.72), t0 + dur);

    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * ratio, t0);
    modG.gain.setValueAtTime(freq * 1.4, t0);
    modG.gain.exponentialRampToValueAtTime(1, t0 + dur * 0.65);

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    mod.connect(modG);
    modG.connect(osc.frequency);
    osc.connect(g);
    g.connect(ac.destination);

    osc.start(t0);
    mod.start(t0);
    osc.stop(t0 + dur + 0.015);
    mod.stop(t0 + dur + 0.015);
  }

  function noiseBurst(ac, t0, dur, filterType, freq, q, gainVal) {
    if (!noiseBuf) return;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ac.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, t0);
    flt.Q.setValueAtTime(q, t0);

    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(ac.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  function servoSweep(ac, t0, fStart, fEnd, dur, gainVal) {
    const osc = ac.createOscillator();
    const flt = ac.createBiquadFilter();
    const g = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(fStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t0 + dur);
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(Math.max(fStart, fEnd) * 1.8, t0);
    flt.Q.setValueAtTime(3.2, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(flt);
    flt.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    get enabled() { return enabled; },
    setEnabled(v) {
      enabled = !!v;
      try { window.localStorage.setItem(storageKey, enabled ? '1' : '0'); } catch (_) {}
      if (enabled) ensure();
      return enabled;
    },
    unlock() { ensure(); },

    /** Stage 1 (0.00s): 4 corner pneumatic clamp-dogs release + blast-doors unseal */
    playLatchUnlock() {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      noiseBurst(ac, t, 0.14, 'highpass', 2800, 1.4, 0.07);
      metallicPing(ac, t, 980, 0.075, 0.085, 2.9);
      metallicPing(ac, t + 0.045, 760, 0.08, 0.075, 2.6);
      servoSweep(ac, t + 0.05, 420, 210, 0.24, 0.035);
    },

    /** Stage 1b (0.14s): Outgoing wings, gantry & perimeter tools fold inward */
    playFoldRetract() {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      for (let i = 0; i < 4; i++) {
        noiseBurst(ac, t + i * 0.042, 0.028, 'bandpass', 1900 + i * 260, 4.2, 0.055);
      }
      metallicPing(ac, t + 0.12, 520, 0.10, 0.07, 2.4);
    },

    /** Stage 2 / 3: Heavy geared axle rotation (meshing brass spur-gear clicks + bearing rumble) */
    playGearDrive(rising = true) {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      const clicks = 6;
      for (let i = 0; i < clicks; i++) {
        const dt = i * 0.052;
        const f = rising ? (320 + i * 55) : (620 - i * 48);
        metallicPing(ac, t + dt, f, 0.045, 0.045, 3.1);
      }
      servoSweep(ac, t, rising ? 130 : 280, rising ? 310 : 115, 0.34, 0.038);
    },

    /** Stage 3b: Heavy cast-iron base deck slams onto brass anvil stops + rebound */
    playDeckSlam(intensity = 1) {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      const k = Math.min(1.4, Math.max(0.4, intensity));
      const sub = ac.createOscillator();
      const sg = ac.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(128, t);
      sub.frequency.exponentialRampToValueAtTime(34, t + 0.22);
      sg.gain.setValueAtTime(0.20 * k, t);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      sub.connect(sg); sg.connect(ac.destination);
      sub.start(t); sub.stop(t + 0.26);

      noiseBurst(ac, t, 0.11, 'bandpass', 920, 1.8, 0.14 * k);
      metallicPing(ac, t + 0.008, 390, 0.19, 0.11 * k, 2.38);
      // Secondary damped bounce clack + clamp dogs re-engaging
      metallicPing(ac, t + 0.13, 620, 0.08, 0.06 * k, 2.8);
      metallicPing(ac, t + 0.19, 880, 0.07, 0.055 * k, 3.0);
    },

    /** Stage 4–6: Sequential unfolding of scissor-table (0), wingL (1), wingR (2), gantry (3), frontProps (4) */
    playSubAssemblyPop(stage = 0) {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      if (stage === 0) {
        // Scissor-lift table elevation + pneumatic slide
        noiseBurst(ac, t, 0.12, 'bandpass', 1650, 2.5, 0.065);
        servoSweep(ac, t, 220, 440, 0.18, 0.032);
        metallicPing(ac, t + 0.09, 640, 0.11, 0.08, 2.65);
      } else if (stage === 1 || stage === 2) {
        // Left / Right wing module ratchet fan-out
        const baseF = stage === 1 ? 740 : 860;
        for (let i = 0; i < 3; i++) {
          noiseBurst(ac, t + i * 0.032, 0.024, 'bandpass', 2200 + i * 320, 5.0, 0.055);
        }
        metallicPing(ac, t + 0.08, baseF, 0.12, 0.085, 2.95);
      } else if (stage === 3) {
        // Main portal gantry + hydraulic pistons erection
        noiseBurst(ac, t, 0.15, 'highpass', 2400, 1.6, 0.06);
        servoSweep(ac, t, 180, 520, 0.24, 0.04);
        metallicPing(ac, t + 0.12, 560, 0.16, 0.095, 2.55);
      } else {
        // Foreground micro-instruments popping up
        metallicPing(ac, t, 1180 + (stage % 3) * 190, 0.065, 0.055, 3.2);
      }
    },

    /** Final Stage: Turret 360° calibration whirr + hardened collet KA-CHUNK + harmonic lock chime */
    playToolheadLock() {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      servoSweep(ac, t, 380, 880, 0.14, 0.035);
      noiseBurst(ac, t + 0.11, 0.055, 'highpass', 3200, 2.2, 0.10);
      metallicPing(ac, t + 0.115, 1140, 0.15, 0.11, 3.12);
      metallicPing(ac, t + 0.165, 1710, 0.24, 0.08, 2.0);
    },

    /** Card Press heavy platen stamp + foil release */
    playCardPressStamp() {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      noiseBurst(ac, t, 0.14, 'lowpass', 720, 1.2, 0.15);
      metallicPing(ac, t + 0.01, 310, 0.18, 0.11, 2.2);
      noiseBurst(ac, t + 0.15, 0.09, 'highpass', 3400, 1.6, 0.055);
    },

    /** Peripheral Umbilical Uncouple: brass quick-release collar pop + steam/air pressure bleed */
    playPipeUncouple() {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      metallicPing(ac, t, 1080, 0.06, 0.075, 2.85);
      metallicPing(ac, t + 0.035, 820, 0.07, 0.065, 2.5);
      noiseBurst(ac, t + 0.015, 0.22, 'bandpass', 3600, 1.8, 0.085);
      servoSweep(ac, t + 0.04, 520, 240, 0.18, 0.03);
    },

    /** Peripheral Umbilical Snap-Dock: 4-port coupler lock + line pressurization surge */
    playPipeCouple() {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      metallicPing(ac, t, 890, 0.075, 0.085, 2.7);
      metallicPing(ac, t + 0.055, 1340, 0.11, 0.095, 3.05);
      noiseBurst(ac, t + 0.05, 0.16, 'bandpass', 1450, 2.4, 0.07);
      servoSweep(ac, t + 0.06, 190, 480, 0.20, 0.035);
    },

    /** Mode-specific station finish ceremony sound (COOL / POLISH / GILD / CHARGE / MIST / GLOW) */
    playCraftFinish(mode = 'neon') {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      if (mode === 'ice' || mode === 'print') {
        noiseBurst(ac, t, 0.28, 'highpass', 3800, 1.5, 0.075);
        metallicPing(ac, t + 0.08, 1560, 0.18, 0.06, 2.1);
      } else if (mode === 'carve' || mode === 'stone') {
        servoSweep(ac, t, 280, 620, 0.26, 0.04);
        metallicPing(ac, t + 0.14, 1220, 0.16, 0.07, 2.4);
      } else if (mode === 'rune' || mode === 'orb' || mode === 'trophy') {
        metallicPing(ac, t, 980, 0.24, 0.07, 2.0);
        metallicPing(ac, t + 0.07, 1470, 0.28, 0.075, 2.0);
      } else {
        noiseBurst(ac, t, 0.12, 'bandpass', 2100, 2.2, 0.06);
        metallicPing(ac, t + 0.05, 1120, 0.16, 0.075, 2.6);
      }
    },

    /** 4-Step Gallery Artifact Forge SFX (0: Die-Cut, 1: Texture Weave/Mill, 2: Foil Stamp, 3: QC Chime) */
    playCraftStep(step = 0) {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      if (step === 0) {
        // Die-cut shear / laser contour slice
        noiseBurst(ac, t, 0.10, 'bandpass', 2600, 2.8, 0.08);
        metallicPing(ac, t + 0.01, 780, 0.11, 0.085, 2.75);
      } else if (step === 1) {
        // Silk loom shuttle / CNC metal brushing pass
        for (let i = 0; i < 3; i++) {
          noiseBurst(ac, t + i * 0.055, 0.045, 'bandpass', 2900 + i * 350, 3.4, 0.055);
        }
        servoSweep(ac, t, 310, 590, 0.20, 0.032);
      } else if (step === 2) {
        // Heavy heated gold-foil intaglio stamp
        noiseBurst(ac, t, 0.14, 'lowpass', 680, 1.3, 0.14);
        metallicPing(ac, t + 0.008, 340, 0.18, 0.11, 2.25);
        metallicPing(ac, t + 0.09, 1280, 0.14, 0.065, 2.9);
      } else {
        // Crystalline QC optical scan chime
        metallicPing(ac, t, 1320, 0.18, 0.07, 2.0);
        metallicPing(ac, t + 0.08, 1760, 0.24, 0.08, 2.0);
      }
    },

    playSwitchClick() {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      metallicPing(ac, t, 1320, 0.045, 0.055, 3.1);
    },

    /** Sub-option switch SFX tailored to each rig (gas purge, spool index, billet clack, web feed, filter wheel, knife switch) */
    playSubOptionSwitch(rigKind = 'neon') {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      if (rigKind === 'neon') {
        noiseBurst(ac, t, 0.16, 'bandpass', 2800, 2.4, 0.075);
        metallicPing(ac, t + 0.02, 1180, 0.09, 0.06, 2.8);
      } else if (rigKind === 'print') {
        servoSweep(ac, t, 320, 680, 0.12, 0.035);
        metallicPing(ac, t + 0.05, 1420, 0.06, 0.055, 3.1);
      } else if (rigKind === 'carve') {
        noiseBurst(ac, t, 0.06, 'lowpass', 950, 1.5, 0.09);
        metallicPing(ac, t + 0.015, 640, 0.09, 0.07, 2.5);
      } else if (rigKind === 'card') {
        noiseBurst(ac, t, 0.09, 'bandpass', 2200, 2.0, 0.065);
        metallicPing(ac, t + 0.03, 980, 0.07, 0.06, 2.7);
      } else if (rigKind === 'laser') {
        metallicPing(ac, t, 1560, 0.14, 0.065, 2.0);
        metallicPing(ac, t + 0.045, 2080, 0.16, 0.055, 2.0);
      } else {
        metallicPing(ac, t, 860, 0.08, 0.075, 2.9);
        servoSweep(ac, t + 0.02, 240, 520, 0.14, 0.032);
      }
    },

    /** Tactile swatch-card riffle clack when flicking left/right through physical material samples */
    playSwatchRiffle() {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      noiseBurst(ac, t, 0.038, 'bandpass', 2450, 2.6, 0.065);
      metallicPing(ac, t + 0.008, 1240, 0.045, 0.045, 2.9);
    },

    /** Crisp steel guillotine / die-cutter shear + scrap pop */
    playDieCutShear() {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      noiseBurst(ac, t, 0.11, 'bandpass', 2750, 2.2, 0.11);
      metallicPing(ac, t + 0.006, 520, 0.14, 0.095, 2.65);
      metallicPing(ac, t + 0.065, 1380, 0.09, 0.06, 3.1);
    },

    /** Pressurized airbrush / inkjet carriage spray hiss */
    playAirbrushMist() {
      const ac = ensure(); if (!ac) return;
      const t = ac.currentTime;
      noiseBurst(ac, t, 0.28, 'highpass', 3400, 1.4, 0.068);
      servoSweep(ac, t + 0.02, 290, 540, 0.22, 0.028);
    },
  };
}
