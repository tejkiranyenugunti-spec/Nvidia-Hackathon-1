"use client";

import { useState, useRef, useCallback } from "react";

const HOW_TO_USE_INSTRUCTIONS =
  "Welcome to Accessibility Navigator. " +
  "To get an accessible route: choose a destination using the search box or the popular destination buttons, then tap Get accessible route. " +
  "Tap Use my location to start from your current position. " +
  "After you get a route, tap Play route to hear the directions aloud. " +
  "Hold the microphone button to ask for a route by voice, then release to send. " +
  "You can report barriers by long-pressing on the map and choosing Report a barrier.";

type VoiceGuidanceProps = {
  voiceText: string | null;
  onVoiceInput: (audioBlob: Blob) => void;
  disabled?: boolean;
  autoPlay?: boolean;
};

export default function VoiceGuidance({
  voiceText,
  onVoiceInput,
  disabled,
  autoPlay = false,
}: VoiceGuidanceProps) {
  const [recording, setRecording] = useState(false);
  const [playing, setPlaying] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const speak = useCallback((text: string) => {
    if (!text || typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.9;
    u.onstart = () => setPlaying(true);
    u.onend = () => setPlaying(false);
    window.speechSynthesis.speak(u);
  }, []);

  const speakRoute = useCallback(() => {
    if (voiceText) speak(voiceText);
  }, [voiceText, speak]);

  const speakInstructions = useCallback(() => {
    speak(HOW_TO_USE_INSTRUCTIONS);
  }, [speak]);

  // Auto-play when voiceText changes (e.g. for visually impaired)
  if (autoPlay && voiceText && !playing && !recording) {
    setTimeout(() => speak(voiceText), 300);
  }

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (chunksRef.current.length) {
          const blob = new Blob(chunksRef.current, { type: "audio/wav" });
          onVoiceInput(blob);
        }
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
    } catch (e) {
      console.error("Microphone access failed", e);
    }
  }, [onVoiceInput]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
      setRecording(false);
    }
  }, [recording]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={playing ? () => window.speechSynthesis?.cancel() : speakInstructions}
          aria-label={playing ? "Stop speaking" : "Listen to how to use this app"}
          className="min-h-[48px] px-4 py-2 rounded-lg bg-[#1a1a1a] border-2 border-[var(--border)] hover:border-[var(--accent)] focus:outline-none focus:border-[var(--accent)]"
        >
          {playing ? "⏹ Stop" : "📢 How to use"}
        </button>
        <button
          type="button"
          disabled={disabled || !voiceText}
          onClick={playing ? () => window.speechSynthesis?.cancel() : speakRoute}
          aria-label={playing ? "Stop speaking" : "Read directions aloud"}
          className="min-h-[48px] min-w-[48px] px-4 py-2 rounded-lg bg-[#1a1a1a] border-2 border-[var(--border)] hover:border-[var(--accent)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-50"
        >
          {playing ? "⏹ Stop" : "🔊 Play route"}
        </button>
      <button
        type="button"
        disabled={disabled}
        onMouseDown={startRecording}
        onMouseUp={stopRecording}
        onMouseLeave={stopRecording}
        onTouchStart={(e) => {
          e.preventDefault();
          startRecording();
        }}
        onTouchEnd={(e) => {
          e.preventDefault();
          stopRecording();
        }}
        aria-label={recording ? "Release to send" : "Hold to talk"}
        className="min-h-[48px] min-w-[48px] px-4 py-2 rounded-lg bg-[#1a1a1a] border-2 border-[var(--border)] hover:border-[var(--accent)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-50"
      >
        {recording ? "🎤 Sending…" : "🎤 Hold to talk"}
      </button>
      </div>
      {voiceText && (
        <p className="text-sm text-gray-500 line-clamp-2" title={voiceText}>
          Voice: {voiceText}
        </p>
      )}
    </div>
  );
}
