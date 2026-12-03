import { once } from "node:events";
import type { Socket } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import { describe, expect, it } from "vitest";

async function withConnection(check: (client: WebSocket, peer: WebSocket, socket: Socket) => Promise<void>) {
  const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
  await once(server, "listening");
  let client: WebSocket | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      (async () => {
        const address = server.address();
        if (!address || typeof address === "string") throw new Error("No loopback port");
        const accepted = new Promise<{ peer: WebSocket; socket: Socket }>(resolve => {
          server.once("connection", (peer, request) => resolve({ peer, socket: request.socket }));
        });
        client = new WebSocket(`ws://127.0.0.1:${address.port}`);
        client.on("error", () => {});
        const opened = once(client, "open");
        const { peer, socket } = await accepted;
        peer.on("error", () => {});
        await opened;
        await check(client, peer, socket);
      })(),
      new Promise<never>((_, reject) => {
        deadline = setTimeout(() => reject(new Error("loopback transport deadline exceeded")), 2500);
      }),
    ]);
  } finally {
    if (deadline) clearTimeout(deadline);
    client?.terminate();
    for (const peer of server.clients) peer.terminate();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
}

describe("production WebSocket transport", () => {
  it("preserves normal bidirectional ping/pong with default options", async () => {
    await withConnection(async (client, peer) => {
      const receivedByClient = once(client, "pong");
      client.ping("client-ping");
      expect((await receivedByClient)[0].toString()).toBe("client-ping");
      const receivedByPeer = once(peer, "pong");
      peer.ping("server-ping");
      expect((await receivedByPeer)[0].toString()).toBe("server-ping");
    });
  });

  it("bounds default automatic client pongs from an untrusted peer", async () => {
    await withConnection(async (client, _peer, socket) => {
      const closed = once(client, "close");
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        // One 183-byte loopback write: 61 valid unmasked one-byte Ping frames.
        // No infinite flood, large payloads, live service or external connection.
        socket.write(Buffer.concat(Array.from({ length: 61 }, () => Buffer.from([0x89, 0x01, 0x78]))));
        const [code] = await Promise.race([
          closed,
          new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("automatic pong cap not enforced")), 1500); }),
        ]);
        expect(code).toBe(1006);
      } finally {
        if (timer) clearTimeout(timer);
      }
    });
  });
});
