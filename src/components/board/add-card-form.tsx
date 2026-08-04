"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2Icon, PlusIcon, SparklesIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useCreateCard } from "@/hooks/useCardMutations";
import { useGenerateCard, type GeneratedCard } from "@/hooks/useGenerateCard";
import type { BoardDetail } from "@/types/board";

/** Fold the AI's acceptance criteria into the Markdown description as a checklist
 * (there is no AC column). The user reviews/edits before saving. */
function buildDescription(ai: GeneratedCard): string {
  const criteria = ai.acceptanceCriteria.filter((c) => c.trim().length > 0);
  if (criteria.length === 0) return ai.description;
  const checklist = criteria.map((c) => `- [ ] ${c}`).join("\n");
  return `${ai.description}\n\n## Acceptance Criteria\n${checklist}`;
}

/** Inline add-card affordance. Optimistically appends a card to the column.
 * Also offers AI "✨ Generate": the input doubles as a rough idea, and the
 * result pre-fills title + description for review before the card is created. */
export function AddCardForm({
  boardId,
  columnId,
}: {
  boardId: string;
  columnId: string;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [description, setDescription] = useState("");
  const createCard = useCreateCard(boardId);
  const generate = useGenerateCard();
  const qc = useQueryClient();

  function reset() {
    setValue("");
    setDescription("");
    generate.reset();
    setOpen(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const title = value.trim();
    if (!title) return;
    const desc = description.trim();
    createCard.mutate({ columnId, title, description: desc || undefined });
    reset();
  }

  function handleGenerate() {
    const idea = value.trim();
    if (!idea) return;
    const boardContext = qc.getQueryData<BoardDetail>(["board", boardId])?.name;
    generate.mutate(
      { idea, boardContext },
      {
        onSuccess: (ai) => {
          setValue(ai.title);
          setDescription(buildDescription(ai));
          toast.success("Card draft ready — review and save");
        },
      },
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-[33px] w-full items-center gap-1.5 rounded-md px-2 text-left text-[12.5px] font-medium text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
      >
        <PlusIcon className="size-3.5" />
        Add a card
        <span className="flex-1" />
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-brand">
          <SparklesIcon className="size-2.5" />
          AI
        </span>
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      data-column-id={columnId}
      className="flex flex-col gap-2 rounded-lg border border-brand bg-card p-2.5 ring-3 ring-brand-soft"
    >
      <textarea
        autoFocus
        data-testid="card-title-input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") reset();
        }}
        disabled={generate.isPending}
        placeholder="What needs doing? Or type a rough idea and let AI shape it."
        rows={2}
        className="w-full resize-none bg-transparent text-[13.5px] leading-snug outline-none disabled:opacity-60"
      />

      {generate.isPending && (
        <div className="flex items-center gap-2 rounded-md bg-brand-soft px-2.5 py-2 text-[12px] font-medium text-brand">
          <Loader2Icon className="size-3.5 animate-spin" aria-hidden />
          Shaping your idea into a card…
        </div>
      )}

      {description !== "" && (
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.05em] text-brand uppercase">
            <SparklesIcon className="size-[11px]" aria-hidden />
            AI draft — yours to edit
          </span>
          <textarea
            data-testid="card-description-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={generate.isPending}
            placeholder="Description"
            rows={7}
            maxLength={5000}
            className="w-full resize-y rounded-md border border-border-strong bg-secondary p-2.5 font-mono text-[12.5px] leading-relaxed outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand-soft disabled:opacity-60"
          />
        </div>
      )}

      {generate.error && (
        <p role="alert" className="text-[12.5px] text-destructive">
          {generate.error.message}
        </p>
      )}

      <div className="flex items-center gap-1.5">
        <Button
          type="submit"
          size="sm"
          disabled={!value.trim() || generate.isPending}
        >
          Add card
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleGenerate}
          disabled={!value.trim() || generate.isPending}
        >
          {generate.isPending ? (
            <Loader2Icon className="animate-spin" />
          ) : (
            <SparklesIcon />
          )}
          {generate.isPending ? "Generating…" : "Generate"}
        </Button>
        <div className="flex-1" />
        <Button type="button" size="sm" variant="ghost" onClick={reset}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
