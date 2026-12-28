// In-memory realtime hub: presence + broadcast per board. Single-instance by design;
// to scale horizontally, back publish()/subscribe() with Redis pub/sub or Postgres LISTEN/NOTIFY.
const hub = (globalThis.__syncboardHub ??= { boards: new Map(), nextId: 1 });

function room(boardId) {
  let r = hub.boards.get(boardId);
  if (!r) {
    r = new Map();
    hub.boards.set(boardId, r);
  }
  return r;
}

/** Only public fields leave the server: id, name, avatar. Never e-mail. */
export function presenceList(boardId) {
  const seen = new Map();
  for (const c of hub.boards.get(boardId)?.values() ?? []) {
    seen.set(c.user.id, { id: c.user.id, name: c.user.name, image: c.user.image ?? null });
  }
  return [...seen.values()];
}

export function publish(boardId, event, data) {
  for (const c of hub.boards.get(boardId)?.values() ?? []) {
    try {
      c.send(event, data);
    } catch {
      /* connection is gone; its cancel handler cleans up */
    }
  }
}

export function subscribe(boardId, user, send, close) {
  const id = hub.nextId++;
  room(boardId).set(id, { user, send, close });
  publish(boardId, "presence", presenceList(boardId));
  return {
    id,
    /** Returns true when this was the user's last connection to the board. */
    leave() {
      const r = hub.boards.get(boardId);
      if (!r || !r.delete(id)) return false;
      const stillHere = [...r.values()].some((c) => c.user.id === user.id);
      if (r.size === 0) hub.boards.delete(boardId);
      publish(boardId, "presence", presenceList(boardId));
      return !stillHere;
    },
  };
}

/** Disconnect a user (membership revoked) or everyone (board deleted). */
export function kick(boardId, userId) {
  const r = hub.boards.get(boardId);
  if (!r) return;
  for (const c of [...r.values()]) {
    if (!userId || c.user.id === userId) {
      try {
        c.send("kicked", { reason: userId ? "removed" : "deleted" });
        c.close();
      } catch {
        /* ignore */
      }
    }
  }
}
