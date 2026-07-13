import { io } from "socket.io-client";

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "", {
      path: "/api/socket",
      transports: ["websocket", "polling"],
      autoConnect: false,
    });
  }
  return socket;
}
