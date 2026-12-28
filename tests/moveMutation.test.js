import { describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { moveMutationOptions } from "../src/lib/moveMutation.js";
import { boardKey, computePosition, upsertCard } from "../src/lib/boardState.js";
import { ApiError } from "../src/lib/apiClient.js";

const card = (over = {}) => ({
  id: "c1",
  columnId: "todo",
  position: 1024,
  version: 1,
  title: "A",
  lock: null,
  ...over,
});

function setup(api) {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  queryClient.setQueryData(boardKey("b"), {
    cards: [card(), card({ id: "c2", position: 2048, title: "B" })],
  });
  const notify = vi.fn();
  const options = moveMutationOptions({ queryClient, boardId: "b", api, notify });
  const run = (vars) => queryClient.getMutationCache().build(queryClient, options).execute(vars);
  const cards = () => queryClient.getQueryData(boardKey("b")).cards;
  return { queryClient, notify, run, cards };
}

describe("optimistic card move", () => {
  it("moves instantly and adopts the server version on success", async () => {
    let seenDuringRequest;
    const api = {
      moveCard: vi.fn(async () => {
        seenDuringRequest = ctx.cards().find((c) => c.id === "c1");
        return { card: card({ columnId: "done", position: 500, version: 2 }) };
      }),
    };
    const ctx = setup(api);
    await ctx.run({ cardId: "c1", columnId: "done", position: 500, version: 1 });
    expect(seenDuringRequest).toMatchObject({ columnId: "done", position: 500, version: 1 });
    expect(ctx.cards().find((c) => c.id === "c1")).toMatchObject({ columnId: "done", version: 2 });
  });

  it("a second move uses the refreshed version (no self-409)", async () => {
    const versions = [];
    const api = {
      moveCard: vi.fn(async (_id, body) => {
        versions.push(body.version);
        return { card: card({ columnId: body.columnId, position: body.position, version: body.version + 1 }) };
      }),
    };
    const ctx = setup(api);
    await ctx.run({ cardId: "c1", columnId: "done", position: 1, version: 1 });
    const fresh = ctx.cards().find((c) => c.id === "c1");
    await ctx.run({ cardId: "c1", columnId: "todo", position: 2, version: fresh.version });
    expect(versions).toEqual([1, 2]);
  });

  it("reverts only the moved card when the server write fails", async () => {
    const api = { moveCard: vi.fn(async () => { throw new ApiError(500, "boom", {}); }) };
    const ctx = setup(api);
    await expect(ctx.run({ cardId: "c1", columnId: "done", position: 9, version: 1 })).rejects.toThrow();
    expect(ctx.cards().find((c) => c.id === "c1")).toMatchObject({ columnId: "todo", position: 1024, version: 1 });
    expect(ctx.notify).toHaveBeenCalledWith(expect.objectContaining({ title: "Move failed" }));
  });

  it("keeps remote updates that arrived mid-flight when reverting", async () => {
    let ctx;
    const api = {
      moveCard: vi.fn(async () => {
        // another user's real-time update lands while our request is in flight
        ctx.queryClient.setQueryData(boardKey("b"), (old) => ({
          ...old,
          cards: upsertCard(old.cards, card({ id: "c2", version: 5, title: "B (edited remotely)", position: 2048 })),
        }));
        throw new ApiError(500, "boom", {});
      }),
    };
    ctx = setup(api);
    await expect(ctx.run({ cardId: "c1", columnId: "done", position: 9, version: 1 })).rejects.toThrow();
    expect(ctx.cards().find((c) => c.id === "c2").title).toBe("B (edited remotely)");
    expect(ctx.cards().find((c) => c.id === "c1").columnId).toBe("todo");
  });

  it("on 409 adopts the winner's card and shows the server's conflict message", async () => {
    const winner = card({ columnId: "review", position: 777, version: 2 });
    const api = {
      moveCard: vi.fn(async () => {
        throw new ApiError(409, "Someone else moved or edited this card first. Your move was reverted.", {
          current: winner,
        });
      }),
    };
    const ctx = setup(api);
    await expect(ctx.run({ cardId: "c1", columnId: "done", position: 9, version: 1 })).rejects.toThrow();
    expect(ctx.cards().find((c) => c.id === "c1")).toEqual(winner);
    expect(ctx.notify).toHaveBeenCalledWith({
      variant: "error",
      title: "Move conflict",
      description: "Someone else moved or edited this card first. Your move was reverted.",
    });
  });

  it("reports WIP-limit and lock rejections distinctly", async () => {
    for (const [status, title] of [[422, "WIP limit reached"], [423, "Card is locked"]]) {
      const api = { moveCard: vi.fn(async () => { throw new ApiError(status, "no", {}); }) };
      const ctx = setup(api);
      await expect(ctx.run({ cardId: "c1", columnId: "done", position: 9, version: 1 })).rejects.toThrow();
      expect(ctx.notify).toHaveBeenCalledWith(expect.objectContaining({ title }));
      expect(ctx.cards().find((c) => c.id === "c1").columnId).toBe("todo");
    }
  });
});

describe("float positions", () => {
  const s = (...p) => p.map((position, i) => ({ id: String(i), position }));
  it("places between neighbours without touching siblings", () => {
    expect(computePosition(s(1024, 2048), 1)).toBe(1536);
  });
  it("handles empty, start and end", () => {
    expect(computePosition([], 0)).toBe(1024);
    expect(computePosition(s(1024), 0)).toBeLessThan(1024);
    expect(computePosition(s(1024), 5)).toBeGreaterThan(1024);
  });
});

describe("upsertCard", () => {
  it("ignores stale versions", () => {
    const cards = [card({ version: 3, title: "new" })];
    expect(upsertCard(cards, card({ version: 2, title: "old" }))[0].title).toBe("new");
  });
});
