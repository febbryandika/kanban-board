"use client";

import { Search, X } from "lucide-react";

/** Header search box. Filters the already-loaded board client-side, so there is
 * no debounce or request per keystroke. */
export function BoardSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="flex h-8 w-[210px] items-center gap-[7px] rounded-md border border-border-strong bg-secondary px-2.5">
      <Search className="size-3.5 shrink-0 text-text-3" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search cards…"
        aria-label="Search cards"
        className="min-w-0 flex-1 bg-transparent text-[13px] outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="flex text-text-3 transition-colors hover:text-foreground"
        >
          <X className="size-[13px]" />
        </button>
      ) : null}
    </div>
  );
}
