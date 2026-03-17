"use client";

import { useState, useCallback } from "react";

const BUILDINGS = [
  "Dr. Martin Luther King Jr. Library",
  "Engineering Building",
  "Student Union",
  "Science Building",
  "Clark Hall",
  "Event Center",
  "Administration Building",
  "MacQuarrie Hall",
  "Tower Hall",
  "Student Wellness Center",
];

type SearchBarProps = {
  onSearch: (query: string, origin?: { lat: number; lon: number; name: string }) => void;
  disabled?: boolean;
  userLocation?: { lat: number; lon: number } | null;
};

export default function SearchBar({
  onSearch,
  disabled,
  userLocation,
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = e.target.value;
      setQuery(v);
      if (!v.trim()) {
        setSuggestions([]);
        return;
      }
      const lower = v.toLowerCase();
      setSuggestions(
        BUILDINGS.filter((b) => b.toLowerCase().includes(lower)).slice(0, 6)
      );
      setShowSuggestions(true);
    },
    []
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const q = query.trim();
      if (!q) return;
      const origin = userLocation
        ? { ...userLocation, name: "Current location" }
        : undefined;
      onSearch(q, origin);
      setShowSuggestions(false);
    },
    [query, onSearch, userLocation]
  );

  const pickSuggestion = (s: string) => {
    setQuery(s);
    setShowSuggestions(false);
    const origin = userLocation
      ? { ...userLocation, name: "Current location" }
      : undefined;
    onSearch(s, origin);
  };

  const popular = ["Dr. Martin Luther King Jr. Library", "Engineering Building", "Student Union", "Event Center", "Science Building"];

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1">
      <p className="text-xs text-gray-500 mb-1">Popular destinations</p>
      <div className="flex flex-wrap gap-2 mb-2">
        {popular.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => {
              setQuery(name);
              setShowSuggestions(false);
              const origin = userLocation ? { ...userLocation, name: "Current location" } : undefined;
              onSearch(name, origin);
            }}
            disabled={disabled}
            className="px-3 py-1.5 rounded-full text-sm bg-[#252525] border border-[var(--border)] text-[var(--fg)] hover:border-[var(--accent)] hover:bg-[#2a2a2a] disabled:opacity-50 transition-colors"
          >
            {name === "Dr. Martin Luther King Jr. Library" ? "Library" : name.replace(/ Building$/, "").replace(/^Student /, "")}
          </button>
        ))}
      </div>
      <label htmlFor="destination-search" className="sr-only">
        Destination (building or address)
      </label>
      <div className="relative">
        <input
          id="destination-search"
          type="text"
          value={query}
          onChange={handleChange}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          onFocus={() => query.trim() && setShowSuggestions(true)}
          placeholder="Where do you need to go? (e.g. Library, Engineering)"
          disabled={disabled}
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={showSuggestions && suggestions.length > 0}
          aria-controls="search-suggestions"
          className="w-full min-h-[48px] px-4 py-3 text-lg bg-[#1a1a1a] border-2 border-[var(--border)] rounded-lg text-[var(--fg)] placeholder:text-gray-500 focus:border-[var(--accent)] focus:outline-none"
        />
        <ul
          id="search-suggestions"
          role="listbox"
          className="absolute z-20 left-0 right-0 mt-1 bg-[#1a1a1a] border-2 border-[var(--border)] rounded-lg shadow-xl max-h-60 overflow-auto"
        >
          {showSuggestions &&
            suggestions.map((s) => (
              <li
                key={s}
                role="option"
                tabIndex={0}
                onMouseDown={() => pickSuggestion(s)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") pickSuggestion(s);
                }}
                className="px-4 py-3 cursor-pointer hover:bg-[#252525] focus:bg-[#252525] focus:outline-none min-h-[48px] flex items-center"
              >
                {s}
              </li>
            ))}
        </ul>
      </div>
      <button
        type="submit"
        disabled={disabled || !query.trim()}
        className="min-h-[48px] px-4 py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-black font-semibold rounded-lg text-lg transition-colors"
      >
        {disabled ? "Loading…" : "Get accessible route"}
      </button>
      {!query.trim() && (
        <p className="text-gray-500 text-xs">e.g. Library, Engineering Building</p>
      )}
    </form>
  );
}
