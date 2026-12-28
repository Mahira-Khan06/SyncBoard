"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { boardKey, upsertColumn } from "@/lib/boardState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

/** Create (column = null) or edit a column: name, WIP limit, delete. */
export function ColumnSettings({ boardId, column, open, onClose }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [name, setName] = useState(column?.name ?? "");
  const [wip, setWip] = useState(column?.wipLimit ? String(column.wipLimit) : "");

  const save = useMutation({
    mutationFn: () => {
      const body = { name: name.trim(), wipLimit: wip.trim() ? Number(wip) : null };
      return column ? api.updateColumn(column.id, body) : api.createColumn(boardId, body);
    },
    onSuccess: ({ column: col }) => {
      qc.setQueryData(boardKey(boardId), (d) => d && { ...d, columns: upsertColumn(d.columns, col) });
      onClose();
      if (!column) {
        setName("");
        setWip("");
      }
    },
    onError: (e) => toast({ variant: "error", title: "Couldn't save column", description: e.message }),
  });

  const remove = useMutation({
    mutationFn: () => api.deleteColumn(column.id),
    onSuccess: () => {
      qc.setQueryData(
        boardKey(boardId),
        (d) =>
          d && {
            ...d,
            columns: d.columns.filter((c) => c.id !== column.id),
            cards: d.cards.filter((c) => c.columnId !== column.id),
          },
      );
      onClose();
    },
    onError: (e) => toast({ variant: "error", title: "Couldn't delete column", description: e.message }),
  });

  return (
    <Modal open={open} onClose={onClose} title={column ? "Column settings" : "Add column"}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) save.mutate();
        }}
      >
        <label className="block text-sm font-medium">
          Name
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required className="mt-1" autoFocus />
        </label>
        <label className="block text-sm font-medium">
          WIP limit <span className="font-normal text-muted">(optional, max cards in this column)</span>
          <Input
            type="number"
            min={1}
            max={99}
            value={wip}
            onChange={(e) => setWip(e.target.value)}
            placeholder="No limit"
            className="mt-1"
          />
        </label>
        <div className="flex items-center justify-between gap-2">
          {column ? (
            <Button
              variant="ghost"
              className="text-danger"
              disabled={remove.isPending}
              onClick={() => {
                if (confirm(`Delete “${column.name}” and every card in it?`)) remove.mutate();
              }}
            >
              Delete
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={!name.trim() || save.isPending}>
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
