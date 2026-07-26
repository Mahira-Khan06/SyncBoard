"use client";
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { getSocket } from "@/lib/socket";

const PresenceContext = createContext(null);

export function PresenceProvider({ boardId, currentUser, children }) {
  const [activeUsers, setActiveUsers] = useState([]);
  const [lockedCards, setLockedCards] = useState({});
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const s = getSocket();
    setSocket(s);

    s.connect();
    s.emit("board:join", { boardId, user: currentUser });

    // Who is on the board
    s.on("presence:users", (users) => setActiveUsers(users));
    s.on("presence:joined", (user) => {
      setActiveUsers((prev) => {
        if (prev.find((u) => u.id === user.id)) return prev;
        return [...prev, user];
      });
    });
    s.on("presence:left", (userId) => {
      setActiveUsers((prev) => prev.filter((u) => u.id !== userId));
      // Release any locks held by this user
      setLockedCards((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((cardId) => {
          if (next[cardId]?.userId === userId) delete next[cardId];
        });
        return next;
      });
    });

    // Card locking
    s.on("card:locked", ({ cardId, user }) => {
      setLockedCards((prev) => ({ ...prev, [cardId]: user }));
    });
    s.on("card:unlocked", ({ cardId }) => {
      setLockedCards((prev) => {
        const next = { ...prev };
        delete next[cardId];
        return next;
      });
    });

    return () => {
      s.emit("board:leave", { boardId });
      s.off("presence:users");
      s.off("presence:joined");
      s.off("presence:left");
      s.off("card:locked");
      s.off("card:unlocked");
      s.disconnect();
    };
  }, [boardId, currentUser]);

  const lockCard = useCallback((cardId) => {
    socket?.emit("card:lock", { boardId, cardId, user: currentUser });
  }, [socket, boardId, currentUser]);

  const unlockCard = useCallback((cardId) => {
    socket?.emit("card:unlock", { boardId, cardId });
  }, [socket, boardId]);

  return (
    <PresenceContext.Provider value={{ activeUsers, lockedCards, socket, lockCard, unlockCard }}>
      {children}
    </PresenceContext.Provider>
  );
}

export function usePresence() {
  const ctx = useContext(PresenceContext);
  if (!ctx) throw new Error("usePresence must be inside PresenceProvider");
  return ctx;
}
