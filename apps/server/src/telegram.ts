import { createHmac, timingSafeEqual } from "node:crypto";
import type { VoterIdentity } from "@theme-voting/shared";

const MAX_AUTH_AGE_SECONDS = 24 * 60 * 60;
const MAX_FUTURE_SKEW_SECONDS = 30;

export function validateTelegramInitData(
  initData: string,
  botToken: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): VoterIdentity {
  if (initData.length === 0 || initData.length > 16_384) {
    throw new Error("Missing or oversized Telegram initData");
  }
  if (botToken === "") {
    throw new Error("Telegram bot token is not configured");
  }

  const parameters = new URLSearchParams(initData);
  const values = new Map<string, string>();
  for (const [key, value] of parameters) {
    if (values.has(key)) {
      throw new Error("Telegram initData contains duplicate fields");
    }
    values.set(key, value);
  }

  const providedHash = values.get("hash");
  if (!providedHash || !/^[a-f0-9]{64}$/i.test(providedHash)) {
    throw new Error("Telegram initData is missing a valid hash");
  }

  const dataCheckString = [...values.entries()]
    .filter(([key]) => key !== "hash")
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secretKey = createHmac("sha256", botToken)
    .update("WebAppData")
    .digest();
  const expectedHash = createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest();
  const actualHash = Buffer.from(providedHash, "hex");
  if (actualHash.length !== expectedHash.length ||
      !timingSafeEqual(actualHash, expectedHash)) {
    throw new Error("Telegram initData signature is invalid");
  }

  const authDate = Number(values.get("auth_date"));
  if (!Number.isSafeInteger(authDate) ||
      authDate > nowSeconds + MAX_FUTURE_SKEW_SECONDS ||
      nowSeconds - authDate > MAX_AUTH_AGE_SECONDS) {
    throw new Error("Telegram initData has expired or an invalid auth date");
  }

  let user: unknown;
  try {
    user = JSON.parse(values.get("user") ?? "null") as unknown;
  } catch {
    throw new Error("Telegram initData has invalid user data");
  }
  if (!user || typeof user !== "object" || !("id" in user) ||
      typeof user.id !== "number" || !Number.isSafeInteger(user.id) || user.id <= 0) {
    throw new Error("Telegram initData has invalid user data");
  }

  return { kind: "telegram", identifier: String(user.id) };
}
