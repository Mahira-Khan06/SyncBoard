import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export function useBoard(boardId) {
  return useQuery({
    queryKey: ["board", boardId],
    queryFn: async () => {
      const res = await fetch(`/api/boards/${boardId}`);
      if (!res.ok) throw new Error("Failed to fetch board");
      return res.json();
    },
    enabled: !!boardId,
    staleTime: 30_000,       // 30s board data is kept fresh via Socket.io
    gcTime: 5 * 60_000,      // 5min garbage collection
    retry: 2,
  });
}

export function useCreateCard(boardId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ columnId, title, position }) => {
      const res = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId, columnId, title, position }),
      });
      if (!res.ok) throw new Error("Failed to create card");
      return res.json();
    },

    onMutate: async (newCard) => {
      // Cancel any in-flight refetches
      await queryClient.cancelQueries({ queryKey: ["board", boardId] });

      // Snapshot for rollback
      const snapshot = queryClient.getQueryData(["board", boardId]);

      const tempCard = {
        _id: `temp-${Date.now()}`,
        boardId,
        columnId: newCard.columnId,
        title: newCard.title,
        position: newCard.position,
        version: 0,
        tags: [],
        assignee: null,
      };

      queryClient.setQueryData(["board", boardId], (old) => {
        if (!old) return old;
        return { ...old, cards: [...old.cards, tempCard] };
      });

      return { snapshot };
    },

    onError: (_err, _vars, ctx) => {
      if (ctx?.snapshot) {
        queryClient.setQueryData(["board", boardId], ctx.snapshot);
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["board", boardId] });
    },
  });
}

export function useDeleteCard(boardId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (cardId) => {
      const res = await fetch(`/api/cards/${cardId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete card");
      return res.json();
    },

    onMutate: async (cardId) => {
      await queryClient.cancelQueries({ queryKey: ["board", boardId] });
      const snapshot = queryClient.getQueryData(["board", boardId]);

      queryClient.setQueryData(["board", boardId], (old) => {
        if (!old) return old;
        return { ...old, cards: old.cards.filter((c) => c._id !== cardId) };
      });

      return { snapshot };
    },

    onError: (_err, _vars, ctx) => {
      if (ctx?.snapshot) {
        queryClient.setQueryData(["board", boardId], ctx.snapshot);
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["board", boardId] });
    },
  });
}
