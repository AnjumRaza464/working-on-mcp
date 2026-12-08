# Step 01 notes

**Live MCP URL:** https://learn-mcp-step-01.anjum-mcp.workers.dev/mcp

A minimal remote MCP server on Cloudflare Workers with two tools, `greet` and `get_time`.
It is stateless: the handler is created once, and `buildServer()` builds a fresh `McpServer` for every request.

## Run it locally

```powershell
cd E:\working-on-mcp\step-01-hello-world
npm install
npm run typecheck
npm run dev            # http://localhost:8787/mcp
```

Test with the MCP Inspector in a second window: `npx @modelcontextprotocol/inspector`,
choose Streamable HTTP, URL `http://localhost:8787/mcp`, then List Tools and call each tool.

## Test

```powershell
npm test
```

`test/greet.test.ts` sends 20 `greet` calls at the same time and checks each reply has its own name.
It runs inside the Workers runtime through `@cloudflare/vitest-plugin`.

## Deploy

```powershell
npx wrangler login     # once
npm run deploy
```

The URL is `https://learn-mcp-step-01.<subdomain>.workers.dev`, plus `/mcp`.

## Connected clients

- Claude: Customize → Connectors → Add custom connector, no auth. Screenshot: `claude.png`.
- ChatGPT: chatgpt.com/plugins → + → Add custom MCP server, no auth → Create as a plugin → install → `@` it. Screenshot: `chatgpt.png`.

## What went wrong and how I fixed it

- I ran `npm install` in the repo root instead of the step folder. A stray `lts` package there pulled in 19 vulnerabilities. Fix: always `cd` into the step folder first.
- I typed `y` as my workers.dev subdomain, which was taken. Fix: choose a longer unique name (`anjum-mcp`).

## Practice questions

Practice: (write your answers here, for example `1 B, 2 D, 3 A, ...`, before opening the answers)

## Reflection

- What I learned: how to build mcp servers, deploy them on cloudflare workers, concept of stateless and the impact of description of a tool to how claude picks to a tool
- What was hard and how I got past it: Most difficult part was reading the cose , using mcp inspector and cloud concept
- What I will learn next on my own:i will try to add a third tool and retest in claude and chatgpt 
