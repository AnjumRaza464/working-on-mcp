// Proves the server is stateless: 20 greet calls sent AT THE SAME TIME must each
// get back their own name. If a server were shared between requests, replies
// could mix up, and this test would catch it.
import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

const PROTOCOL = "2026-07-28";

// Builds one MCP tools/call request, the way Claude or ChatGPT would send it.
function greetRequest(id: number, name: string): Request {
  return new Request("http://localhost/mcp", {
    method: "POST",
    headers: {
      // A real HTTP client always sends Host; the handler rejects requests without it.
      host: "localhost",
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": PROTOCOL,
      "mcp-method": "tools/call",
      "mcp-name": "greet",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: {
        name: "greet",
        arguments: { name },
        // Since 2026-07-28 there is no handshake: every request says which
        // protocol version and client capabilities it uses.
        _meta: {
          "io.modelcontextprotocol/protocolVersion": PROTOCOL,
          "io.modelcontextprotocol/clientCapabilities": {},
        },
      },
    }),
  });
}

describe("greet", () => {
  it("answers 20 concurrent calls, each with its own name", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `user-${i}`);

    // Promise.all sends all 20 requests together instead of one after another.
    const responses = await Promise.all(
      names.map((name, i) => exports.default.fetch(greetRequest(i, name))),
    );

    for (const [i, response] of responses.entries()) {
      expect(response.status).toBe(200);
      const body = (await response.json()) as {
        id: number;
        result: { structuredContent: { greeting: string } };
      };
      expect(body.id).toBe(i);
      expect(body.result.structuredContent.greeting).toBe(`Hello, ${names[i]}! Welcome to Stockroom.`);
    }
  });
});
