"use client";

type RouteStepsProps = {
  directions: string | null;
  error: string | null;
  loading?: boolean;
  onStepClick?: (index: number) => void;
  routeStart?: string | null;
  routeDestination?: string | null;
};

export default function RouteSteps({
  directions,
  error,
  loading,
  onStepClick,
  routeStart,
  routeDestination,
}: RouteStepsProps) {
  if (loading) {
    return (
      <div
        className="p-4 rounded-lg bg-[#1a1a1a] border-2 border-[var(--accent)] animate-pulse"
        role="status"
        aria-live="polite"
      >
        <p className="text-[var(--accent)] font-medium">Planning your accessible route…</p>
        <p className="text-gray-400 text-sm mt-1">Checking barriers and building your route.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="p-4 rounded-lg border-2 border-[var(--danger)] bg-[#1a1a1a]"
        role="alert"
      >
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  if (!directions && !loading && !error) {
    return (
      <div className="p-4 rounded-lg bg-[#1a1a1a] border border-[var(--border)]">
        <p className="text-gray-300 mb-2">
          <strong>Get directions:</strong>
        </p>
        <ol className="list-decimal list-inside text-gray-400 space-y-1 text-sm">
          <li>Type a destination above (e.g. &quot;Library&quot;, &quot;Engineering Building&quot;)</li>
          <li>Select your accessibility needs below</li>
          <li>Click <strong className="text-[var(--accent)]">Get accessible route</strong></li>
        </ol>
        <p className="text-gray-500 mt-2 text-xs">
          Make sure the backend is running on port 8000 and API keys are set.
        </p>
      </div>
    );
  }

  // Split by common step patterns for optional step highlighting
  const parts = directions.split(/\n+(?=\d+\.|\*|•|-|\d+\))/).filter(Boolean);
  const symbols = ["📍", "①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩", "→"];

  return (
    <div
      className="p-4 rounded-lg bg-[#1a1a1a] border border-[var(--border)] overflow-auto max-h-[40vh]"
      role="region"
      aria-label="Step-by-step directions"
    >
      {(routeStart || routeDestination) && (
        <div className="mb-3 pb-3 border-b border-[var(--border)] text-sm">
          <p className="text-gray-400 flex items-center gap-2 flex-wrap">
            <span aria-hidden="true">📍</span> <strong className="text-[var(--fg)]">Start</strong> {routeStart ?? "—"}
            <span className="text-gray-500 mx-1" aria-hidden="true">→</span>
            <span aria-hidden="true">🏁</span> <strong className="text-[var(--fg)]">End</strong> {routeDestination ?? "—"}
          </p>
        </div>
      )}
      <div className="prose prose-invert prose-p:leading-relaxed max-w-none">
        {parts.length > 1 ? (
          <ol className="list-none space-y-2 pl-0">
            {parts.map((part, i) => (
              <li
                key={i}
                className="flex gap-2 min-h-[44px] cursor-pointer hover:bg-[#252525] rounded px-2 -mx-2 items-start"
                onClick={() => onStepClick?.(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") onStepClick?.(i);
                }}
                tabIndex={0}
              >
                <span className="text-[var(--accent)] shrink-0" aria-hidden="true">
                  {symbols[i] ?? "→"}
                </span>
                <span className="whitespace-pre-wrap text-[var(--fg)]">
                  {part.trim()}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <div className="whitespace-pre-wrap text-[var(--fg)]">
            {directions}
          </div>
        )}
      </div>
    </div>
  );
}
