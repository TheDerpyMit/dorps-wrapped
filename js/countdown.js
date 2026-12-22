/**
 * Countdown Timer to December 31, 2026 Unlock
 */

export function createCountdown({ targetISO, onTick, onUnlock }) {
  const targetMs = new Date(targetISO).getTime();
  let intervalId = null;

  function compute() {
    const now = Date.now();
    const diff = Math.max(0, targetMs - now);

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    onTick({
      days: String(days).padStart(2, "0"),
      hours: String(hours).padStart(2, "0"),
      mins: String(mins).padStart(2, "0"),
      secs: String(secs).padStart(2, "0"),
      unlocked: diff === 0,
    });

    if (diff === 0) {
      stop();
      if (onUnlock) onUnlock();
    }
  }

  function start() {
    compute();
    intervalId = window.setInterval(compute, 1000);
  }

  function stop() {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  }

  return { start, stop, isUnlocked: () => Date.now() >= targetMs };
}
