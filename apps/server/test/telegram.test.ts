import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { sendTelegramInvitation } from "../src/telegram-invite.js";
import { validateTelegramInitData } from "../src/telegram.js";

const botToken = "test-bot-token";

function createInitData(userId: number, authDate = Math.floor(Date.now() / 1000)): string {
  const fields = {
    auth_date: String(authDate),
    query_id: "test-query",
    user: JSON.stringify({ id: userId, first_name: "Test" }),
  };
  const dataCheckString = Object.entries(fields)
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secretKey = createHmac("sha256", botToken).update("WebAppData").digest();
  const hash = createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  return new URLSearchParams({ ...fields, hash }).toString();
}

describe("Telegram Mini App authentication", () => {
  it("extracts the identity only from valid, recent signed initData", () => {
    expect(validateTelegramInitData(createInitData(123456), botToken))
      .toEqual({ kind: "telegram", identifier: "123456" });
  });

  it("rejects modified and expired initData", () => {
    const signed = createInitData(123456);
    expect(() => validateTelegramInitData(
      signed.replace("test-query", "modified-query"),
      botToken,
    )).toThrow("signature is invalid");

    const now = 2_000_000;
    expect(() => validateTelegramInitData(
      createInitData(123456, now - 86_401),
      botToken,
      now,
    )).toThrow("expired");
  });
});

describe("Telegram invitation command", () => {
  it("sends a Mini App button to the requested chat", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );

    await sendTelegramInvitation(
      "-100123",
      botToken,
      "https://voting.example.com/app",
      fetcher,
    );

    expect(fetcher).toHaveBeenCalledWith(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          chat_id: "-100123",
          text: "Open the theme voting app to cast your vote.",
          reply_markup: {
            inline_keyboard: [[{
              text: "Open theme voting",
              web_app: { url: "https://voting.example.com/app" },
            }]],
          },
        }),
      }),
    );
  });

  it("rejects insecure URLs and reports Telegram API errors", async () => {
    await expect(sendTelegramInvitation(
      "123",
      botToken,
      "http://voting.example.com",
    )).rejects.toThrow("must be a valid HTTPS URL");

    await expect(sendTelegramInvitation(
      "123",
      botToken,
      "https://voting.example.com",
      vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ ok: false, description: "chat not found" }), {
          status: 400,
        }),
      ),
    )).rejects.toThrow("chat not found");
  });
});
