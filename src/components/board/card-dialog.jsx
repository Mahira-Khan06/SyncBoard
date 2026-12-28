"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { boardKey, removeCard, upsertCard } from "@/lib/boardState";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export function CardDialog({ boardId, card, onClose }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  // Version captured when the editor opened: if someone else saves meanwhile, our save gets a 409.
  const [baseVersion] = useState(card.version);

  const save = useMutation({
    // `card.version` is the version this editor started from: stale edits get a 409.
    mutationFn: () => api.updateCard(card.id, { title: title.trim(), description, version: baseVersion }),
    onSuccess: ({ card: fresh }) => {
      qc.setQueryData(boardKey(boardId), (d) => d && { ...d, cards: upsertCard(d.cards, fresh) });
      onClose();
    },
    onError: (e) => {
      if (e.status === 409 && e.body?.current) {
        qc.setQueryData(
          boardKey(boardId),
          (d) => d && { ...d, cards: d.cards.map((c) => (c.id === card.id ? e.body.current : c)) },
        );
        toast({ variant: "error", title: "Edit conflict", description: e.message });
        onClose();
        return;
      }
      toast({ variant: "error", title: e.status === 423 ? "Card is locked" : "Couldn't save", description: e.message });
    },
  });

  const del = useMutation({
    mutationFn: () => api.deleteCard(card.id),
    onSuccess: () => {
      qc.setQueryData(boardKey(boardId), (d) => d && { ...d, cards: removeCard(d.cards, card.id) });
      onClose();
    },
    onError: (e) => toast({ variant: "error", title: "Couldn't delete", description: e.message }),
  });

  return (
    <Modal open onClose={onClose} title="Edit card" wide>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) save.mutate();
        }}
      >
        <label className="block text-sm font-medium">
          Title
          <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required className="mt-1" autoFocus />
        </label>
        <label className="block text-sm font-medium">
          Description
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} maxLength={5000} className="mt-1" />
        </label>
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            className="text-danger"
            disabled={del.isPending}
            onClick={() => {
              if (confirm("Delete this card?")) del.mutate();
            }}
          >
            Delete
          </Button>
          <Button type="submit" disabled={!title.trim() || save.isPending}>
            {save.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
