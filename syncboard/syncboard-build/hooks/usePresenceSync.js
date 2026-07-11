import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

export function usePresenceSync({ socket, boardId }) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!socket || !boardId) return;

    function onCardMoved({ cardId, columnId, position }) {
      queryClient.setQueryData(["board", boardId], (old) => {
        if (!old) return old;
        return {
          ...old,
          cards: old.cards.map((c) =>
            c._id === cardId ? { ...c, columnId, position } : c
          ),
        };
      });
    }

    function onCardCreated(card) {
      queryClient.setQueryData(["board", boardId], (old) => {
        if (!old) return old;
        // Avoid duplicate if we're the creator
        if (old.cards.find((c) => c._id === card._id)) return old;
        return { ...old, cards: [...old.cards, card] };
      });
    }

    function onCardUpdated(card) {
      queryClient.setQueryData(["board", boardId], (old) => {
        if (!old) return old;
        return {
          ...old,
          cards: old.cards.map((c) => (c._id === card._id ? card : c)),
        };
      });
    }

    socket.on("card:moved:broadcast", onCardMoved);
    socket.on("card:created:broadcast", onCardCreated);
    socket.on("card:updated:broadcast", onCardUpdated);

    return () => {
      socket.off("card:moved:broadcast", onCardMoved);
      socket.off("card:created:broadcast", onCardCreated);
      socket.off("card:updated:broadcast", onCardUpdated);
    };
  }, [socket, boardId, queryClient]);
}
