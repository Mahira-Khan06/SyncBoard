"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { api } from "@/lib/apiClient";
import { boardKey, upsertCard } from "@/lib/boardState";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function AddCard({ boardId, column, full }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");

  const create = useMutation({
    mutationFn: () => api.createCard(column.id, { title: title.trim() }),
    onSuccess: ({ card }) => {
      qc.setQueryData(boardKey(boardId), (d) => d && { ...d, cards: upsertCard(d.cards, card) });
      setTitle("");
      setOpen(false);
    },
    onError: (e) =>
      toast({
        variant: "error",
        title: e.status === 422 ? "WIP limit reached" : "Couldn't add card",
        description: e.message,
      }),
  });

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        disabled={full}
        title={full ? "This column is at its WIP limit" : undefined}
        className="mt-2 flex w-full cursor-pointer items-center gap-1.5 rounded-xl px-2 py-2 text-sm text-muted hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus className="h-4 w-4" /> Add card
      </button>
    );
  }
  return (
    <form
      className="mt-2 space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (title.trim()) create.mutate();
      }}
    >
      <Textarea
        autoFocus
        rows={2}
        value={title}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form.requestSubmit();
          }
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder="What needs doing?"
        aria-label={`New card in ${column.name}`}
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!title.trim() || create.isPending}>
          Add
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
