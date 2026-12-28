import { errorResponse, requireUser, uuid } from "@/lib/api";
import { requireMember } from "@/lib/access";
import { releaseUserLocks } from "@/lib/cards";
import { presenceList, subscribe } from "@/lib/hub";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Server-Sent Events stream for one board. Identity is the verified session, membership is
 * checked before the stream opens, and presence only exposes {id, name, image}.
 */
export async function GET(req, ctx) {
  try {
    const user = await requireUser();
    const { boardId: raw } = await ctx.params;
    const boardId = uuid(raw);
    await requireMember(boardId, user.id);

    const enc = new TextEncoder();
    let sub;
    let timer;
    let closed = false;
    let cleanupFn;

    const stream = new ReadableStream({
      start(controller) {
        const write = (chunk) => {
          if (!closed) controller.enqueue(enc.encode(chunk));
        };
        const send = (event, data) => write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        const cleanup = async () => {
          if (closed) return;
          closed = true;
          clearInterval(timer);
          const last = sub?.leave();
          // Disconnect = release: locks never outlive their owner's last connection.
          if (last) await releaseUserLocks(boardId, user.id).catch(() => {});
          try {
            controller.close();
          } catch {
            /* already closed */
          }
        };
        write(`retry: 3000\n\n`);
        sub = subscribe(boardId, user, send, cleanup);
        send("presence", presenceList(boardId));
        timer = setInterval(() => write(`: ping\n\n`), 20_000);
        req.signal.addEventListener("abort", cleanup);
        cleanupFn = cleanup;
      },
      cancel() {
        return cleanupFn?.();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
