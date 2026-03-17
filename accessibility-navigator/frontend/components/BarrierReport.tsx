"use client";

import { useState, useCallback } from "react";

const BARRIER_TYPES = [
  "broken_elevator",
  "construction",
  "blocked_ramp",
  "missing_curb_cut",
  "broken_tactile",
  "temporary_closure",
  "other",
] as const;

const SEVERITIES = ["minor", "major", "impassable"] as const;

type BarrierReportProps = {
  onReport: (report: {
    location: { lat: number; lon: number; name?: string };
    barrier_type: string;
    description: string;
    severity: string;
  }) => void;
  onCancel: () => void;
  location?: { lat: number; lon: number } | null;
  disabled?: boolean;
};

export default function BarrierReport({
  onReport,
  onCancel,
  location,
  disabled,
}: BarrierReportProps) {
  const [barrierType, setBarrierType] = useState<string>(BARRIER_TYPES[0]);
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<string>("major");

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const loc = location || { lat: 37.3352, lon: -121.8811, name: "SJSU campus" };
      onReport({
        location: loc,
        barrier_type: barrierType,
        description: description.trim() || "No description",
        severity,
      });
    },
    [location, barrierType, description, severity, onReport]
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="p-4 rounded-lg bg-[#1a1a1a] border-2 border-[var(--warn)] space-y-4"
      aria-labelledby="barrier-report-heading"
    >
      <h2 id="barrier-report-heading" className="text-lg font-semibold">
        Report a barrier
      </h2>
      <div>
        <label htmlFor="barrier-type" className="block mb-1">
          Type
        </label>
        <select
          id="barrier-type"
          value={barrierType}
          onChange={(e) => setBarrierType(e.target.value)}
          disabled={disabled}
          className="w-full min-h-[48px] px-4 py-2 bg-[#0a0a0a] border-2 border-[var(--border)] rounded-lg text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
        >
          {BARRIER_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="barrier-desc" className="block mb-1">
          Description
        </label>
        <textarea
          id="barrier-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={disabled}
          rows={3}
          placeholder="e.g. North elevator out of service"
          className="w-full px-4 py-2 bg-[#0a0a0a] border-2 border-[var(--border)] rounded-lg text-[var(--fg)] placeholder:text-gray-500 focus:border-[var(--accent)] focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor="barrier-severity" className="block mb-1">
          Severity
        </label>
        <select
          id="barrier-severity"
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          disabled={disabled}
          className="w-full min-h-[48px] px-4 py-2 bg-[#0a0a0a] border-2 border-[var(--border)] rounded-lg text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
        >
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={disabled || !description.trim()}
          className="min-h-[48px] px-4 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-black font-semibold rounded-lg"
        >
          Submit report
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={disabled}
          className="min-h-[48px] px-4 py-2 bg-[#333] hover:bg-[#444] rounded-lg"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
