import { api as defaultApi } from "@/lib/apiClient";
import { applyOptimisticMove, boardKey, upsertCard } from "@/lib/boardState";

/**
 * TanStack Query options for moving a card.
 *  - onMutate: move instantly in the cache, remember the card's previous state
 *  - onSuccess: adopt the server's card, so `version` is fresh for the next move
 *  - onError: revert ONLY that card (remote updates received meanwhile are kept);
 *             on 409 adopt the server's current card and tell the user why
 */
export function moveMutationOptions({ queryClient, boardId, api = defaultApi, notify = () => {} }) {
  const key = boardKey(boardId);
  const setCards = (fn) =>
    queryClient.setQueryData(key, (old) => (old ? { ...old, cards: fn(old.cards) } : old));

  return {
    mutationFn: ({ cardId, columnId, position, version }) =>
      api.moveCard(cardId, { columnId, position, version }),

    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previousCard = queryClient.getQueryData(key)?.cards.find((c) => c.id === vars.cardId);
      setCards((cards) => applyOptimisticMove(cards, vars));
      return { previousCard };
    },

    onSuccess: (data) => {
      setCards((cards) => upsertCard(cards, data.card));
    },

    onError: (err, vars, ctx) => {
      const current = err?.body?.current;
      if (err?.status === 409 && current) {
        // Server state wins. Force-replace even if versions look equal locally.
        setCards((cards) => cards.map((c) => (c.id === current.id ? current : c)));
        notify({ variant: "error", title: "Move conflict", description: err.message });
        queryClient.invalidateQueries({ queryKey: key });
        return;
      }
      if (ctx?.previousCard) {
        setCards((cards) => cards.map((c) => (c.id === vars.cardId ? ctx.previousCard : c)));
      } else {
        queryClient.invalidateQueries({ queryKey: key });
      }
      const title = err?.status === 423 ? "Card is locked" : err?.status === 422 ? "WIP limit reached" : "Move failed";
      notify({ variant: "error", title, description: err?.message ?? "Something went wrong." });
    },
  };
}
