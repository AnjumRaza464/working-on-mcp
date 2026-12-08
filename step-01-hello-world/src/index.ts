// Step 01: a minimal remote MCP server on Cloudflare Workers.
// Clients (Claude, ChatGPT) send MCP requests to POST /mcp over Streamable HTTP.
import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// The factory runs once PER REQUEST and builds a brand-new server.
// Nothing about a request is kept in module scope, so two users' calls
// can never share state (see the concurrency test in test/).
function buildServer(): McpServer {
  const server = new McpServer({ name: "learn-mcp-step-01", version: "1.0.0" });

  server.registerTool(
    "greet",
    {
      title: "Greet someone",
      description:
        "Say hello to a person by name. Use this when the user asks you to greet, welcome or say hi to someone.",
      inputSchema: z.object({
        name: z.string().trim().min(1).max(100).describe("The person's name, for example \"Ayesha\""),
      }),
      outputSchema: z.object({ greeting: z.string() }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ name }) => {
      const output = { greeting: `Hello, ${name}! Welcome to Stockroom.` };
      return { content: [{ type: "text", text: output.greeting }], structuredContent: output };
    },
  );

  server.registerTool(
    "get_time",
    {
      title: "Get the current time",
      description:
        "Get the current date and time. Use this when the user asks what time or date it is, optionally in a specific place.",
      inputSchema: z.object({
        timezone: z
          .string()
          .max(64)
          .optional()
          .describe("An IANA time zone such as \"Asia/Karachi\" or \"Europe/London\". Leave out for UTC."),
      }),
      outputSchema: z.object({ timezone: z.string(), time: z.string(), iso: z.string() }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ timezone }) => {
      const tz = timezone ?? "UTC";
      const now = new Date();
      let time: string;
      try {
        time = new Intl.DateTimeFormat("en-GB", { timeZone: tz, dateStyle: "full", timeStyle: "long" }).format(now);
      } catch {
        // A clear, recoverable error: the model can retry with a valid zone.
        return {
          isError: true,
          content: [{ type: "text", text: `Unknown time zone "${tz}". Use an IANA name such as "Asia/Karachi".` }],
        };
      }
      const output = { timezone: tz, time, iso: now.toISOString() };
      return { content: [{ type: "text", text: `It is ${time} in ${tz}.` }], structuredContent: output };
    },
  );

  return server;
}

// The handler is created ONCE, when the Worker starts. It holds no request data;
// it only calls buildServer() for each request that reaches /mcp.
const mcpHandler = createMcpHandler(buildServer, { route: "/mcp" });

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/mcp") {
      return mcpHandler(request, env, ctx);
    }
    return new Response("learn-mcp-step-01 is running. The MCP endpoint is /mcp.", {
      headers: { "content-type": "text/plain" },
    });
  },
} satisfies ExportedHandler<Env>;
