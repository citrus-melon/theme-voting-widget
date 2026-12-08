import http from "node:http";
import type { HealthResponse } from "@theme-voting/shared";

const port = Number(process.env.PORT ?? 3001);

const server = http.createServer((request, response) => {
  if (request.method === "GET" && request.url === "/health") {
    const body: HealthResponse = {
      ok: true,
      service: "theme-voting-server",
    };
    response.writeHead(200, {
      "content-type": "application/json",
      "cache-control": "no-store",
    });
    response.end(JSON.stringify(body));
    return;
  }

  response.writeHead(404, { "content-type": "application/json" });
  response.end(JSON.stringify({ error: "Not found" }));
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Theme voting server listening on http://localhost:${port}`);
});
