"use client";

import { useState } from "react";
import {
  ArchiveIcon,
  BarChart3Icon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  useArchiveAllCards,
  useDeleteColumn,
  useSetColumnWip,
} from "@/hooks/useColumnMutations";

/** WIP limits the menu cycles through. `null` clears the limit. */
const WIP_STEPS: (number | null)[] = [3, 5, 8, null];

/** Per-column actions: rename (delegated to the header's inline input), WIP
 * limit, archive-all, and a confirmed delete (optimistic). */
export function ColumnMenu({
  boardId,
  columnId,
  columnName,
  wip,
  onRename,
}: {
  boardId: string;
  columnId: string;
  columnName: string;
  wip: number | null;
  onRename: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const deleteColumn = useDeleteColumn(boardId);
  const setWip = useSetColumnWip(boardId);
  const archiveAll = useArchiveAllCards(boardId);

  // Cycle to the next step, so the whole control is one menu item as designed.
  const nextWip = WIP_STEPS[(WIP_STEPS.indexOf(wip) + 1) % WIP_STEPS.length];
  const wipLabel =
    wip === null
      ? `Set a WIP limit (${WIP_STEPS[0]})`
      : nextWip === null
        ? `WIP limit: ${wip} → off`
        : `WIP limit: ${wip} → ${nextWip}`;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon-sm" aria-label="Column actions" />
          }
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onRename}>
            <PencilIcon />
            Rename column
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              setWip.mutate({
                columnId,
                wip: wip === null ? WIP_STEPS[0] : nextWip,
              })
            }
          >
            <BarChart3Icon />
            {wipLabel}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setArchiveOpen(true)}
          >
            <ArchiveIcon />
            Archive all cards
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2Icon />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive every card here?</AlertDialogTitle>
            <AlertDialogDescription>
              Every card in “{columnName}” moves to the Archive. This is a soft
              delete — you can restore them one by one.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                archiveAll.mutate(columnId);
                setArchiveOpen(false);
              }}
            >
              Archive all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete column?</AlertDialogTitle>
            <AlertDialogDescription>
              “{columnName}” and all of its cards will be permanently deleted.
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                deleteColumn.mutate(columnId);
                setConfirmOpen(false);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
