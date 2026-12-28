// Pure helpers for board state. No React, no network: easy to unit-test.

export const POSITION_STEP = 1024;
export const boardKey = (boardId) => ["board", boardId];

export const byPosition = (a, b) => a.position - b.position;

export function cardsInColumn(cards, columnId) {
  return cards.filter((c) => c.columnId === columnId).sort(byPosition);
}

/**
 * Float ordering: the new position sits between its two neighbours, so no sibling is touched.
 * `siblings` must be sorted and must NOT include the card being placed.
 */
export function computePosition(siblings, index) {
  if (siblings.length === 0) return POSITION_STEP;
  if (index <= 0) return siblings[0].position - POSITION_STEP;
  if (index >= siblings.length) return siblings[siblings.length - 1].position + POSITION_STEP;
  return (siblings[index - 1].position + siblings[index].position) / 2;
}

/** Insert or replace a card, but never let an older version overwrite a newer one. */
export function upsertCard(cards, card) {
  const i = cards.findIndex((c) => c.id === card.id);
  if (i === -1) return [...cards, card];
  if (cards[i].version > card.version) return cards;
  const next = cards.slice();
  next[i] = card;
  return next;
}

export function removeCard(cards, cardId) {
  return cards.filter((c) => c.id !== cardId);
}

export function patchCard(cards, cardId, patch) {
  return cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c));
}

/** Optimistic move: relocate the card locally but keep its version (the server bumps it). */
export function applyOptimisticMove(cards, { cardId, columnId, position }) {
  return cards.map((c) => (c.id === cardId ? { ...c, columnId, position, lock: null } : c));
}

export function upsertColumn(columns, column) {
  const i = columns.findIndex((c) => c.id === column.id);
  const next = i === -1 ? [...columns, column] : columns.map((c) => (c.id === column.id ? column : c));
  return next.sort(byPosition);
}

export function prependActivity(list, activity) {
  if (list.some((a) => a.id === activity.id)) return list;
  return [activity, ...list].slice(0, 100);
}
