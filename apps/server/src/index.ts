import http from "node:http";
import type { HealthResponse } from "@theme-voting/shared";
import { configurationStatus, loadThemeConfiguration } from "./config.js";
import { ResponseStore } from "./persistence.js";

const port = Number(process.env.PORT ?? 3001);
const configuration = loadThemeConfiguration();
const store = new ResponseStore();

function json(response: http.ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, {
    "content-type": "application/json",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(body));
}

const server = http.createServer((request, response) => {
  if (request.method === "GET" && request.url === "/health") {
    const body: HealthResponse = {
      ok: true,
      service: "theme-voting-server",
    };
    json(response, 200, body);
    return;
  }

  if (request.method === "GET" && request.url === "/api/config") {
    json(response, 200, configuration);
    return;
  }

  if (request.method === "GET" && request.url === "/api/config-status") {
    json(response, 200, configurationStatus(configuration, store.list()));
    return;
  }

  response.writeHead(404, { "content-type": "application/json" });
  response.end(JSON.stringify({ error: "Not found" }));
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Theme voting server listening on http://localhost:${port}`);
});
