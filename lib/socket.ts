import { io, type Socket } from "socket.io-client";

let socket: Socket | undefined;

// Lazy singleton: created on first use in the browser, never during SSR.
export function getSocket(): Socket {
  socket ??= io(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080", {
    withCredentials: true,
    autoConnect: false,
  });
  return socket;
}
