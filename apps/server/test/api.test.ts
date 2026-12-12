import { createHmac } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createServer } from "../src/index.js";
import { loadThemeConfiguration } from "../src/config.js";
import { ResponseStore } from "../src/persistence.js";

const directories: string[] = [];
const servers: Array<ReturnType<typeof createServer>> = [];
const stores: ResponseStore[] = [];
const telegramBotToken = "test-bot-token";

function createTelegramInitData(userId: number): string {
  const fields = {
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: "api-test-query",
    user: JSON.stringify({ id: userId }),
  };
  const dataCheckString = Object.entries(fields)
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secretKey = createHmac("sha256", "WebAppData").update(telegramBotToken).digest();
  const hash = createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  return new URLSearchParams({ ...fields, hash }).toString();
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) =>
    new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    }),
  ));
  for (const store of stores.splice(0)) {
    store.close();
  }
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

async function startTestServer(): Promise<{ baseUrl: string; store: ResponseStore }> {
  const directory = mkdtempSync(join(tmpdir(), "theme-api-"));
  directories.push(directory);
  const store = new ResponseStore(join(directory, "votes.sqlite"));
  stores.push(store);
  const server = createServer({
    configuration: loadThemeConfiguration(),
    store,
    telegramBotToken,
  });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;
  return { baseUrl: `http://127.0.0.1:${address.port}`, store };
}

describe("response API", () => {
  it("creates, retrieves, and reloads one name response", async () => {
    const { baseUrl } = await startTestServer();

    const created = await fetch(
      `${baseUrl}/api/responses/name/Alex`,
      {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          proposals: [["forest"], ["forest", "ocean"]],
          completed: true,
        }),
      },
    );
    expect(created.status).toBe(200);
    const saved = await created.json();
    expect(saved.identity).toEqual({ kind: "name", identifier: "Alex" });
    expect(saved.proposals).toEqual([["forest"], ["forest", "ocean"]]);
    expect(saved.completed).toBe(true);

    const retrieved = await fetch(`${baseUrl}/api/responses/name/Alex`);
    expect(retrieved.status).toBe(200);
    expect(await retrieved.json()).toEqual(saved);
  });

  it("does not create a response during retrieval", async () => {
    const { baseUrl, store } = await startTestServer();

    const retrieved = await fetch(`${baseUrl}/api/responses/name/Nobody`);
    expect(retrieved.status).toBe(404);
    expect(await retrieved.json()).toEqual({ error: "Response not found" });
    expect(store.get({ kind: "name", identifier: "Nobody" })).toBeNull();
  });

  it("patches only the fields supplied and canonicalizes proposals", async () => {
    const { baseUrl } = await startTestServer();

    await fetch(`${baseUrl}/api/responses/name/Alex`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ proposals: [["ocean", "forest", "ocean"]] }),
    });

    const patched = await fetch(`${baseUrl}/api/responses/name/Alex`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ completed: true }),
    });
    expect(patched.status).toBe(200);
    expect(await patched.json()).toMatchObject({
      proposals: [["forest", "ocean"]],
      completed: true,
    });

    const proposalPatch = await fetch(`${baseUrl}/api/responses/name/Alex`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ proposals: [] }),
    });
    expect(proposalPatch.status).toBe(200);
    expect(await proposalPatch.json()).toMatchObject({
      proposals: [],
      completed: true,
    });
  });

  it("rejects malformed identities, updates, and unknown new theme IDs", async () => {
    const { baseUrl } = await startTestServer();

    expect((await fetch(`${baseUrl}/api/responses/unknown/Alex`)).status).toBe(400);

    const emptyPatch = await fetch(`${baseUrl}/api/responses/name/Alex`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    expect(emptyPatch.status).toBe(400);

    const emptyProposal = await fetch(`${baseUrl}/api/responses/name/Alex`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ proposals: [[]] }),
    });
    expect(emptyProposal.status).toBe(400);

    const unknownTheme = await fetch(`${baseUrl}/api/responses/name/Alex`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ proposals: [["removed-theme"]] }),
    });
    expect(unknownTheme.status).toBe(400);
  });

  it("allows a removed theme to remain in an existing response", async () => {
    const { baseUrl, store } = await startTestServer();
    store.save(
      { kind: "name", identifier: "Alex" },
      [["removed-theme"], ["forest", "removed-theme"]],
    );

    const patched = await fetch(`${baseUrl}/api/responses/name/Alex`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ proposals: [["removed-theme"], ["forest"]] }),
    });
    expect(patched.status).toBe(200);
    expect((await patched.json()).proposals).toEqual([
      ["forest"],
      ["removed-theme"],
    ]);
  });

  it("requires signed Telegram initData and binds requests to its user ID", async () => {
    const { baseUrl, store } = await startTestServer();
    const endpoint = `${baseUrl}/api/responses/telegram/123456`;

    const preflight = await fetch(`${baseUrl}/api/telegram/auth`, { method: "OPTIONS" });
    expect(preflight.headers.get("access-control-allow-methods")).toContain("POST");

    expect((await fetch(endpoint)).status).toBe(401);

    const unauthenticatedWrite = await fetch(endpoint, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ proposals: [] }),
    });
    expect(unauthenticatedWrite.status).toBe(401);
    expect(store.get({ kind: "telegram", identifier: "123456" })).toBeNull();

    const authenticated = await fetch(endpoint, {
      headers: { "x-telegram-init-data": createTelegramInitData(123456) },
    });
    expect(authenticated.status).toBe(404);

    const mismatched = await fetch(`${baseUrl}/api/responses/telegram/654321`, {
      headers: { "x-telegram-init-data": createTelegramInitData(123456) },
    });
    expect(mismatched.status).toBe(403);

    const auth = await fetch(`${baseUrl}/api/telegram/auth`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ initData: createTelegramInitData(123456) }),
    });
    expect(auth.status).toBe(200);
    expect(await auth.json()).toEqual({
      identity: { kind: "telegram", identifier: "123456" },
    });
  });

  it("returns aggregate results for existing name and Telegram identities", async () => {
    const { baseUrl } = await startTestServer();

    await fetch(`${baseUrl}/api/responses/name/Alex`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        proposals: [["forest"], ["forest", "ocean"]],
        completed: true,
      }),
    });
    await fetch(`${baseUrl}/api/responses/name/Blair`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        proposals: [["ocean"]],
        completed: false,
      }),
    });

    const aggregate = await fetch(`${baseUrl}/api/results/name/Alex`);
    expect(aggregate.status).toBe(200);
    const body = await aggregate.json();
    expect(body.completedResponseCount).toBe(1);
    expect(body.themes).toContainEqual({
      theme: ["forest"],
      approvalCount: 1,
      compatibilityCount: 1,
    });
    expect(body.themes).toContainEqual({
      theme: ["forest", "ocean"],
      approvalCount: 1,
      compatibilityCount: 1,
    });

    expect((await fetch(`${baseUrl}/api/results/name/Missing`)).status).toBe(404);

    const telegramEndpoint = `${baseUrl}/api/results/telegram/123456`;
    expect((await fetch(telegramEndpoint)).status).toBe(401);
    const mismatchedTelegramResults = await fetch(
      `${baseUrl}/api/results/telegram/654321`,
      { headers: { "x-telegram-init-data": createTelegramInitData(123456) } },
    );
    expect(mismatchedTelegramResults.status).toBe(403);

    await fetch(`${baseUrl}/api/responses/telegram/123456`, {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        "x-telegram-init-data": createTelegramInitData(123456),
      },
      body: JSON.stringify({ proposals: [["cosmos"]], completed: true }),
    });
    const telegramResults = await fetch(telegramEndpoint, {
      headers: { "x-telegram-init-data": createTelegramInitData(123456) },
    });
    expect(telegramResults.status).toBe(200);
  });

  it("exports trusted aggregate and full-response reports as JSON, HTML, and CSV", async () => {
    const { baseUrl } = await startTestServer();

    await fetch(`${baseUrl}/api/responses/name/Alex`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        proposals: [["forest"], ["forest", "ocean"]],
        completed: true,
      }),
    });

    const jsonResponse = await fetch(`${baseUrl}/api/trusted/results`);
    expect(jsonResponse.status).toBe(200);
    expect(jsonResponse.headers.get("cache-control")).toBe("no-store");
    const report = await jsonResponse.json();
    expect(report.aggregates.completedResponseCount).toBe(1);
    expect(report.responses).toEqual([
      expect.objectContaining({
        identity: { kind: "name", identifier: "Alex" },
        completed: true,
      }),
    ]);

    const htmlResponse = await fetch(`${baseUrl}/api/trusted/results?format=html`);
    expect(htmlResponse.headers.get("content-type")).toContain("text/html");
    const html = await htmlResponse.text();
    expect(html).toContain("Full responses");
    expect(html).toContain("Alex");
    expect(html).toContain("forest");

    const csvResponse = await fetch(`${baseUrl}/api/trusted/results?format=csv`);
    expect(csvResponse.headers.get("content-type")).toContain("text/csv");
    expect(csvResponse.headers.get("content-disposition")).toContain("theme-voting-results.csv");
    const csv = await csvResponse.text();
    expect(csv).toContain("name,Alex,true");
  });
});
