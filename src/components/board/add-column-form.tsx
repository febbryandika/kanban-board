"use client";

import { useState } from "react";
import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateColumn } from "@/hooks/useColumnMutations";

/** Trailing "Add a column" affordance. Optimistically appends to the board and
 * reconciles on settle (see `useCreateColumn`). `self-start` keeps it top-aligned
 * while real columns stretch to fill the board height. */
export function AddColumnForm({ boardId }: { boardId: string }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const createColumn = useCreateColumn(boardId);

  function reset() {
    setValue("");
    setOpen(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = value.trim();
    if (!name) return;
    createColumn.mutate(name);
    reset();
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-11 w-[250px] shrink-0 items-center gap-2 self-start rounded-xl border border-dashed border-border-strong px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:border-brand hover:text-brand"
      >
        <PlusIcon className="size-[15px]" />
        Add a column
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-[290px] shrink-0 flex-col gap-2.5 self-start rounded-xl border border-brand bg-card p-2.5 ring-3 ring-brand-soft"
    >
      <Input
        autoFocus
        value={value}
        maxLength={40}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") reset();
        }}
        placeholder="Name this stage…"
        aria-label="Column name"
        className="h-8 border-border-strong bg-secondary text-[13px]"
      />
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={!value.trim()}>
          Add column
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={reset}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
