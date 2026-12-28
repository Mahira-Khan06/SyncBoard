"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  boardKey,
  patchCard,
  prependActivity,
  removeCard,
  upsertCard,
  upsertColumn,
} from "@/lib/boardState";

/**
 * Subscribes to the board's SSE stream and writes every event straight into the
 * TanStack Query cache. The UI renders from that cache (no local copies), so
 * remote changes show up immediately.
 */
export function useBoardEvents(boardId, { onGone } = {}) {
  const qc = useQueryClient();
  const [presence, setPresence] = useState([]);
  const [status, setStatus] = useState("connecting");
  const onGoneRef = useRef(onGone);
  useEffect(() => {
    onGoneRef.current = onGone;
  });

  useEffect(() => {
    const key = boardKey(boardId);
    const update = (fn) => qc.setQueryData(key, (old) => (old ? fn(old) : old));
    const es = new EventSource(`/api/boards/${boardId}/events`);
    let hasOpened = false;
    const on = (name, handler) =>
      es.addEventListener(name, (e) => {
        try {
          handler(JSON.parse(e.data));
        } catch {
          /* ignore malformed event */
        }
      });

    es.onopen = () => {
      setStatus("live");
      // After a reconnect we may have missed events: resync once.
      if (hasOpened) qc.invalidateQueries({ queryKey: key });
      hasOpened = true;
    };
    es.onerror = () => setStatus(es.readyState === EventSource.CLOSED ? "offline" : "reconnecting");

    on("presence", (list) => setPresence(list));
    for (const ev of ["card:created", "card:updated", "card:moved"]) {
      on(ev, ({ card }) => update((d) => ({ ...d, cards: upsertCard(d.cards, card) })));
    }
    on("card:deleted", ({ cardId }) => update((d) => ({ ...d, cards: removeCard(d.cards, cardId) })));
    on("lock", ({ cardId, lock }) => update((d) => ({ ...d, cards: patchCard(d.cards, cardId, { lock }) })));
    for (const ev of ["column:created", "column:updated"]) {
      on(ev, ({ column }) => update((d) => ({ ...d, columns: upsertColumn(d.columns, column) })));
    }
    on("column:deleted", ({ columnId }) =>
      update((d) => ({
        ...d,
        columns: d.columns.filter((c) => c.id !== columnId),
        cards: d.cards.filter((c) => c.columnId !== columnId),
      })),
    );
    on("activity", (a) => update((d) => ({ ...d, activities: prependActivity(d.activities, a) })));
    on("members:changed", () => qc.invalidateQueries({ queryKey: key }));
    on("board:refresh", () => qc.invalidateQueries({ queryKey: key }));
    on("board:deleted", () => onGoneRef.current?.("deleted"));
    on("kicked", ({ reason }) => {
      es.close();
      onGoneRef.current?.(reason);
    });

    return () => es.close();
  }, [boardId, qc]);

  return { presence, status };
}
