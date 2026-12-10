import http from "node:http";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  ApiErrorResponse,
  HealthResponse,
  ResponseUpdateRequest,
  ThemeProposal,
  VoterIdentity,
  VoterResponse,
} from "@theme-voting/shared";
import {
  validateThemeProposal,
} from "@theme-voting/shared";
import { configurationStatus, loadThemeConfiguration } from "./config.js";
import { ResponseStore } from "./persistence.js";
import { validateTelegramInitData } from "./telegram.js";

const port = Number(process.env.PORT ?? 3001);

function json(response: http.ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, {
    "content-type": "application/json",
    "cache-control": "no-store",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, PUT, PATCH, OPTIONS",
    "access-control-allow-headers": "content-type,x-telegram-init-data",
  });
  response.end(JSON.stringify(body));
}

async function readJson(request: http.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += Buffer.byteLength(chunk);
    if (size > 1_000_000) {
      throw new Error("Request body exceeds 1 MB");
    }
    chunks.push(Buffer.from(chunk));
  }

  const text = Buffer.concat(chunks).toString("utf8");
  if (text.trim() === "") {
    return {};
  }
  return JSON.parse(text) as unknown;
}

function parseIdentity(pathname: string): VoterIdentity | null {
  const match = /^\/api\/responses\/(name|telegram)\/([^/]+)$/.exec(pathname);
  if (!match) {
    return null;
  }

  let identifier: string;
  try {
    identifier = decodeURIComponent(match[2]!).trim();
  } catch {
    return null;
  }
  if (identifier === "" || identifier.length > 200) {
    return null;
  }
  return { kind: match[1] as "name" | "telegram", identifier };
}

function error(response: http.ServerResponse, status: number, message: string): void {
  const body: ApiErrorResponse = { error: message };
  json(response, status, body);
}

function parseUpdate(value: unknown): ResponseUpdateRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Request body must be a JSON object");
  }

  const candidate = value as Record<string, unknown>;
  const update: ResponseUpdateRequest = {};
  if (candidate.proposals !== undefined) {
    if (!Array.isArray(candidate.proposals)) {
      throw new Error("proposals must be an array");
    }
    update.proposals = candidate.proposals.map((proposal) => {
      if (!Array.isArray(proposal)) {
        throw new Error("Each proposal must be an array of theme IDs");
      }
      return validateThemeProposal(proposal as string[]);
    });
  }
  if (candidate.completed !== undefined) {
    if (typeof candidate.completed !== "boolean") {
      throw new Error("completed must be a boolean");
    }
    update.completed = candidate.completed;
  }
  if (update.proposals === undefined && update.completed === undefined) {
    throw new Error("PATCH requires proposals or completed");
  }
  return update;
}

function validateConfiguredProposals(
  proposals: readonly ThemeProposal[],
  activeIds: ReadonlySet<string>,
  existing: VoterResponse | null,
): void {
  const retainedIds = new Set(
    existing?.proposals.flatMap((proposal) => [...proposal]) ?? [],
  );
  for (const proposal of proposals) {
    for (const themeId of proposal) {
      if (!activeIds.has(themeId) && !retainedIds.has(themeId)) {
        throw new Error(`Unknown partial theme ID: ${themeId}`);
      }
    }
  }
}

export function createServer(options?: {
  configuration?: ReturnType<typeof loadThemeConfiguration>;
  store?: ResponseStore;
  telegramBotToken?: string;
}): http.Server {
  const configuration = options?.configuration ?? loadThemeConfiguration();
  const store = options?.store ?? new ResponseStore();
  const telegramBotToken = options?.telegramBotToken ?? process.env.TELEGRAM_BOT_TOKEN;
  const activeIds = new Set(configuration.partialThemes.map((theme) => theme.id));

  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://localhost");

      if (request.method === "OPTIONS") {
        response.writeHead(204, {
          "cache-control": "no-store",
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET, POST, PUT, PATCH, OPTIONS",
          "access-control-allow-headers": "content-type,x-telegram-init-data",
        });
        response.end();
        return;
      }

      if (request.method === "GET" && url.pathname === "/health") {
        const body: HealthResponse = {
          ok: true,
          service: "theme-voting-server",
        };
        json(response, 200, body);
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/config") {
        json(response, 200, configuration);
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/config-status") {
        json(response, 200, configurationStatus(configuration, store.list()));
        return;
      }

      if (request.method === "POST" && url.pathname === "/api/telegram/auth") {
        if (!telegramBotToken) {
          error(response, 503, "Telegram authentication is not configured");
          return;
        }
        let body: unknown;
        try {
          body = await readJson(request);
        } catch (cause) {
          error(
            response,
            400,
            cause instanceof Error ? cause.message : "Invalid request body",
          );
          return;
        }
        const initData = body && typeof body === "object" && !Array.isArray(body)
          ? (body as Record<string, unknown>).initData
          : undefined;
        if (typeof initData !== "string") {
          error(response, 400, "initData must be a string");
          return;
        }
        try {
          const identity = validateTelegramInitData(
            initData,
            telegramBotToken,
          );
          json(response, 200, { identity });
        } catch (cause) {
          error(
            response,
            401,
            cause instanceof Error ? cause.message : "Telegram authentication failed",
          );
        }
        return;
      }

      if (url.pathname.startsWith("/api/responses/")) {
        const identity = parseIdentity(url.pathname);
        if (!identity) {
          error(response, 400, "Invalid voter identity");
          return;
        }

        if (identity.kind === "telegram") {
          if (!telegramBotToken) {
            error(response, 503, "Telegram authentication is not configured");
            return;
          }
          const initData = request.headers["x-telegram-init-data"];
          if (typeof initData !== "string") {
            error(response, 401, "Telegram authentication is required");
            return;
          }
          try {
            const authenticatedIdentity = validateTelegramInitData(
              initData,
              telegramBotToken,
            );
            if (authenticatedIdentity.identifier !== identity.identifier) {
              error(response, 403, "Telegram identity does not match the request");
              return;
            }
          } catch (cause) {
            error(
              response,
              401,
              cause instanceof Error ? cause.message : "Telegram authentication failed",
            );
            return;
          }
        }

        if (request.method === "GET") {
          const saved = store.get(identity);
          if (!saved) {
            error(response, 404, "Response not found");
            return;
          }
          json(response, 200, saved);
          return;
        }

        if (request.method === "PUT" || request.method === "PATCH") {
          let body: unknown;
          try {
            body = await readJson(request);
          } catch (cause) {
            const message = cause instanceof SyntaxError
              ? "Invalid JSON request body"
              : cause instanceof Error
                ? cause.message
                : "Invalid request body";
            error(response, 400, message);
            return;
          }

          let update: ResponseUpdateRequest;
          try {
            update = request.method === "PUT"
              ? (() => {
                  const candidate = body as Record<string, unknown>;
                  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
                    throw new Error("Request body must be a JSON object");
                  }
                  if (!Array.isArray(candidate.proposals)) {
                    throw new Error("PUT requires proposals");
                  }
                  if (candidate.completed !== undefined &&
                      typeof candidate.completed !== "boolean") {
                    throw new Error("completed must be a boolean");
                  }
                  return {
                    proposals: candidate.proposals.map((proposal) => {
                      if (!Array.isArray(proposal)) {
                        throw new Error("Each proposal must be an array of theme IDs");
                      }
                      return validateThemeProposal(proposal as string[]);
                    }),
                    ...(candidate.completed !== undefined
                      ? { completed: candidate.completed as boolean }
                      : {}),
                  };
                })()
              : parseUpdate(body);
          } catch (cause) {
            error(
              response,
              400,
              cause instanceof Error ? cause.message : "Invalid update",
            );
            return;
          }

          const existing = store.get(identity);
          const proposals = update.proposals ??
            (existing?.proposals as readonly ThemeProposal[] | undefined) ??
            [];

          try {
            validateConfiguredProposals(proposals, activeIds, existing);
          } catch (cause) {
            error(
              response,
              400,
              cause instanceof Error ? cause.message : "Invalid proposals",
            );
            return;
          }

          const saved = store.save(
            identity,
            proposals,
            update.completed ?? existing?.completed ?? false,
          );
          json(response, 200, saved);
          return;
        }

        error(response, 405, "Method not allowed");
        return;
      }

      error(response, 404, "Not found");
    } catch (cause) {
      error(
        response,
        500,
        cause instanceof Error ? cause.message : "Internal server error",
      );
    }
  });
}

const entryPath = fileURLToPath(import.meta.url);
const invokedPath = process.argv[1] ? resolve(process.argv[1]) : null;
if (invokedPath === entryPath) {
  const server = createServer();
  server.listen(port, "0.0.0.0", () => {
    console.log(`Theme voting server listening on http://localhost:${port}`);
  });
}
