
import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server } from "socket.io";

const dev  = process.env.NODE_ENV !== "production";
const port = parseInt(process.env.PORT ?? "3000", 10);
const app  = next({ dev });
const handle = app.getRequestHandler();
const boardPresence = new Map();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(httpServer, {
    path: "/api/socket",
    cors: {
      origin: process.env.NEXTAUTH_URL ?? "http://localhost:3000",
      methods: ["GET", "POST"],
    },
    transports: ["websocket", "polling"],
  });

  io.on("connection", (socket) => {
    let currentBoardId = null;
    let currentUser    = null;

    socket.on("board:join", ({ boardId, user }) => {
      currentBoardId = boardId;
      currentUser    = user;

      socket.join(boardId);
      if (!boardPresence.has(boardId)) {
        boardPresence.set(boardId, new Map());
      }
      boardPresence.get(boardId).set(socket.id, user);

      const users = Array.from(boardPresence.get(boardId).values());
      socket.emit("presence:users", users);
      socket.to(boardId).emit("presence:joined", user);
    });

    socket.on("board:leave", ({ boardId }) => {
      handleLeave(boardId, socket);
    });

    socket.on("card:lock", ({ boardId, cardId, user }) => {
      socket.to(boardId).emit("card:locked", { cardId, user });
    });

    socket.on("card:unlock", ({ boardId, cardId }) => {
      socket.to(boardId).emit("card:unlocked", { cardId });
    });

    socket.on("card:moved", (event) => {
      socket.to(event.boardId).emit("card:moved:broadcast", event);
      io.to(event.boardId).emit("card:moved:broadcast", event);
    });

    socket.on("card:created", (event) => {
      socket.to(event.boardId).emit("card:created:broadcast", event);
    });

    socket.on("disconnect", () => {
      if (currentBoardId) {
        handleLeave(currentBoardId, socket);
      }
    });
  });

  function handleLeave(boardId, socket) {
    socket.leave(boardId);
    const room = boardPresence.get(boardId);
    if (room) {
      room.delete(socket.id);
      if (room.size === 0) boardPresence.delete(boardId);
    }
    if (currentUser) {
      socket.to(boardId).emit("presence:left", currentUser?.id);
      socket.to(boardId).emit("card:unlock:all", { userId: currentUser?.id });
    }
  }

  httpServer.listen(port, () => {
    console.log(`\n  ▲ SyncBoard ready on http://localhost:${port}`);
    console.log(`   Socket.io attached at /api/socket\n`);
  });
});
