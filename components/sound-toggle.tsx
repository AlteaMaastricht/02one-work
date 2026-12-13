"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

export function SoundToggle() {
  const [enabled, setEnabled] = useState(false);
  const context = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (typeof AudioContext === "undefined") return;
    try {
      setEnabled(sessionStorage.getItem("02one-sound") === "on");
    } catch {}
    return () => {
      void context.current?.close();
      context.current = null;
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const onClick = (event: MouseEvent) => {
      if (
        event.isTrusted &&
        event.target instanceof Element &&
        event.target.closest("a, button:not([data-sound]), summary")
      ) {
        void tick();
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [enabled]);

  async function tick() {
    try {
      const audio = (context.current ??= new AudioContext());
      if (audio.state === "suspended") await audio.resume();
      if (audio.state !== "running") return;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const now = audio.currentTime;
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(820, now);
      oscillator.frequency.exponentialRampToValueAtTime(280, now + 0.026);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(now);
      oscillator.stop(now + 0.032);
    } catch {
      /* Audio may be disabled in an embedded browser. */
    }
  }

  function toggle() {
    if (typeof AudioContext === "undefined") return;
    if (!enabled) void tick();
    setEnabled(!enabled);
    try {
      sessionStorage.setItem("02one-sound", enabled ? "off" : "on");
    } catch {}
  }

  const Icon = enabled ? Volume2 : VolumeX;
  return (
    <button
      className="sound-toggle"
      data-sound
      type="button"
      aria-pressed={enabled}
      onClick={toggle}
    >
      <Icon size={15} />
      <span>Sound {enabled ? "on" : "off"}</span>
    </button>
  );
}
