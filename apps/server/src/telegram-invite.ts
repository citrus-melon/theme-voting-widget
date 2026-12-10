import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

interface TelegramApiResponse {
  ok?: boolean;
  description?: string;
}

export async function sendTelegramInvitation(
  chatId: string,
  botToken: string,
  miniAppUrl: string,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  const destination = chatId.trim();
  if (!destination) {
    throw new Error("A Telegram chat ID is required");
  }
  if (!botToken) {
    throw new Error("TELEGRAM_BOT_TOKEN is required");
  }

  let url: URL;
  try {
    url = new URL(miniAppUrl);
  } catch {
    throw new Error("TELEGRAM_WEB_APP_URL must be a valid HTTPS URL");
  }
  if (url.protocol !== "https:" || !url.hostname) {
    throw new Error("TELEGRAM_WEB_APP_URL must be a valid HTTPS URL");
  }

  const response = await fetcher(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: destination,
      text: "Open the theme voting app to cast your vote.",
      reply_markup: {
        inline_keyboard: [[{
          text: "Open theme voting",
          web_app: { url: url.toString() },
        }]],
      },
    }),
  });

  let result: TelegramApiResponse;
  try {
    result = await response.json() as TelegramApiResponse;
  } catch {
    throw new Error(`Telegram API returned an invalid response (HTTP ${response.status})`);
  }
  if (!response.ok || result.ok !== true) {
    throw new Error(result.description ?? `Telegram API request failed (HTTP ${response.status})`);
  }
}

function run(): Promise<void> {
  const args = process.argv.slice(2);
  if (args[0] === "--") args.shift();
  const [chatId, ...extraArguments] = args;
  if (!chatId || extraArguments.length > 0) {
    throw new Error("Usage: pnpm telegram:invite -- <chat-id>");
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const miniAppUrl = process.env.TELEGRAM_WEB_APP_URL;
  if (!miniAppUrl) {
    throw new Error("TELEGRAM_WEB_APP_URL is required");
  }

  return sendTelegramInvitation(chatId, botToken ?? "", miniAppUrl).then(() => {
    console.log(`Telegram Mini App invitation sent to chat ${chatId}.`);
  });
}

const entryPath = fileURLToPath(import.meta.url);
const invokedPath = process.argv[1] ? resolve(process.argv[1]) : null;
if (invokedPath === entryPath) {
  void Promise.resolve().then(run).catch((cause: unknown) => {
    console.error(cause instanceof Error ? cause.message : "Could not send Telegram invitation");
    process.exitCode = 1;
  });
}
