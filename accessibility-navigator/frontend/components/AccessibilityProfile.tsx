"use client";

import { useState, useCallback } from "react";

export type ProfileOption =
  | "wheelchair_manual"
  | "wheelchair_electric"
  | "visual_impairment"
  | "mobility_aid"
  | "hearing_impairment"
  | "cognitive"
  | "temporary_injury";

export type AccessibilityProfileState = {
  needs: ProfileOption[];
  avoidStairs: boolean;
  avoidSteepSlopes: boolean;
  avoidGravel: boolean;
  needElevator: boolean;
};

const LABELS: Record<ProfileOption, string> = {
  wheelchair_manual: "Wheelchair (manual)",
  wheelchair_electric: "Wheelchair (electric)",
  visual_impairment: "Visual impairment",
  mobility_aid: "Mobility aid",
  hearing_impairment: "Hearing impairment",
  cognitive: "Cognitive",
  temporary_injury: "Temporary injury",
};

type AccessibilityProfileProps = {
  value: AccessibilityProfileState;
  onChange: (v: AccessibilityProfileState) => void;
  disabled?: boolean;
};

export default function AccessibilityProfile({
  value,
  onChange,
  disabled,
}: AccessibilityProfileProps) {
  const toggle = useCallback(
    (opt: ProfileOption) => {
      const next = value.needs.includes(opt)
        ? value.needs.filter((n) => n !== opt)
        : [...value.needs, opt];
      onChange({ ...value, needs: next });
    },
    [value, onChange]
  );

  return (
    <section aria-labelledby="accessibility-heading" className="space-y-4">
      <h2 id="accessibility-heading" className="text-lg font-semibold">
        Accessibility needs
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {(Object.keys(LABELS) as ProfileOption[]).map((opt) => (
          <button
            key={opt}
            type="button"
            disabled={disabled}
            onClick={() => toggle(opt)}
            aria-pressed={value.needs.includes(opt)}
            className="min-h-[48px] px-4 py-2 rounded-lg border-2 text-left transition-colors focus:outline-none focus:border-[var(--accent)] disabled:opacity-60"
            style={{
              borderColor: value.needs.includes(opt) ? "var(--accent)" : "var(--border)",
              backgroundColor: value.needs.includes(opt) ? "rgba(34,197,94,0.15)" : "#1a1a1a",
            }}
          >
            {LABELS[opt]}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border)]">
        <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
          <input
            type="checkbox"
            checked={value.avoidStairs}
            onChange={(e) => onChange({ ...value, avoidStairs: e.target.checked })}
            disabled={disabled}
            className="w-6 h-6 rounded border-2 border-[var(--border)] accent-[var(--accent)]"
          />
          <span>Avoid stairs</span>
        </label>
        <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
          <input
            type="checkbox"
            checked={value.avoidSteepSlopes}
            onChange={(e) =>
              onChange({ ...value, avoidSteepSlopes: e.target.checked })
            }
            disabled={disabled}
            className="w-6 h-6 rounded border-2 border-[var(--border)] accent-[var(--accent)]"
          />
          <span>Avoid steep slopes</span>
        </label>
        <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
          <input
            type="checkbox"
            checked={value.avoidGravel}
            onChange={(e) => onChange({ ...value, avoidGravel: e.target.checked })}
            disabled={disabled}
            className="w-6 h-6 rounded border-2 border-[var(--border)] accent-[var(--accent)]"
          />
          <span>Avoid gravel / unpaved</span>
        </label>
        <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
          <input
            type="checkbox"
            checked={value.needElevator}
            onChange={(e) =>
              onChange({ ...value, needElevator: e.target.checked })
            }
            disabled={disabled}
            className="w-6 h-6 rounded border-2 border-[var(--border)] accent-[var(--accent)]"
          />
          <span>Need elevator access</span>
        </label>
      </div>
    </section>
  );
}

export function profileToApi(p: AccessibilityProfileState): {
  needs: string[];
  avoid: string[];
} {
  const needs = p.needs.map((n) => n.replace("_", " "));
  const avoid: string[] = [];
  if (p.avoidStairs) avoid.push("stairs");
  if (p.avoidSteepSlopes) avoid.push("steep_slopes");
  if (p.avoidGravel) avoid.push("gravel");
  if (p.needElevator) avoid.push("stairs"); // imply elevator for multi-floor
  return { needs, avoid };
}
