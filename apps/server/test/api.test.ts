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
});
