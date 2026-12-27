(function (global) {
  "use strict";

  let audioCtx = null;

  function ensureAudioContext() {
    if (!audioCtx) {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playBeep() {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    for (let i = 0; i < 3; i += 1) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now + i * 0.28);
      gain.gain.setValueAtTime(0.18, now + i * 0.28);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.28 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.28);
      osc.stop(now + i * 0.28 + 0.24);
    }
  }

  function formatSeconds(total) {
    const safe = Math.max(0, Math.floor(total));
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    const s = safe % 60;
    const mm = String(m).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    return h > 0 ? h + ":" + mm + ":" + ss : mm + ":" + ss;
  }

  function createTimerManager(onChange) {
    const timers = [];
    let nextId = 1;
    let tickHandle = null;

    function notify() {
      if (typeof onChange === "function") {
        onChange(timers.slice());
      }
    }

    function stopLoopIfIdle() {
      const anyRunning = timers.some((t) => t.running);
      if (!anyRunning && tickHandle !== null) {
        clearInterval(tickHandle);
        tickHandle = null;
      }
    }

    function tick() {
      const now = Date.now();
      let changed = false;
      for (let i = 0; i < timers.length; i += 1) {
        const t = timers[i];
        if (!t.running) continue;
        const left = Math.max(0, Math.ceil((t.endAt - now) / 1000));
        if (left !== t.remaining) {
          t.remaining = left;
          changed = true;
        }
        if (left === 0) {
          t.running = false;
          t.done = true;
          changed = true;
          playBeep();
        }
      }
      stopLoopIfIdle();
      if (changed) notify();
    }

    function startLoop() {
      if (tickHandle === null) {
        tickHandle = setInterval(tick, 250);
      }
    }

    function add(label, durationSeconds) {
      const dur = Math.max(1, Math.round(Number(durationSeconds) || 0));
      ensureAudioContext();
      timers.push({
        id: nextId,
        label: (label || "Timer").trim(),
        duration: dur,
        remaining: dur,
        running: true,
        done: false,
        endAt: Date.now() + dur * 1000,
      });
      nextId += 1;
      startLoop();
      notify();
    }

    function toggle(id) {
      const t = timers.find((x) => x.id === id);
      if (!t) return;
      ensureAudioContext();
      if (t.running) {
        t.remaining = Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000));
        t.running = false;
      } else {
        if (t.remaining <= 0) {
          t.remaining = t.duration;
          t.done = false;
        }
        t.endAt = Date.now() + t.remaining * 1000;
        t.running = true;
        startLoop();
      }
      stopLoopIfIdle();
      notify();
    }

    function reset(id) {
      const t = timers.find((x) => x.id === id);
      if (!t) return;
      t.running = false;
      t.done = false;
      t.remaining = t.duration;
      stopLoopIfIdle();
      notify();
    }

    function remove(id) {
      const idx = timers.findIndex((x) => x.id === id);
      if (idx === -1) return;
      timers.splice(idx, 1);
      stopLoopIfIdle();
      notify();
    }

    return { add, toggle, reset, remove, formatSeconds, playBeep };
  }

  global.KitchenTimers = {
    createTimerManager,
    formatSeconds,
    playBeep,
  };
})(window);
