interface TelegramWebApp {
  initData: string;
  platform: string;
  ready(): void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
    TelegramWebviewProxy?: unknown;
    TelegramWebviewProxyProto?: unknown;
  }
}

export interface TelegramLaunch {
  isTelegram: boolean;
  initData: string;
  webApp?: TelegramWebApp;
}

export function getTelegramLaunch(): TelegramLaunch {
  const webApp = window.Telegram?.WebApp;
  if (!webApp) {
    return { isTelegram: false, initData: "" };
  }

  const initData = webApp.initData ?? "";
  const isTelegram = initData !== "" ||
    (webApp.platform !== "" && webApp.platform !== "unknown") ||
    window.TelegramWebviewProxy !== undefined ||
    window.TelegramWebviewProxyProto !== undefined;
  return { isTelegram, initData, webApp };
}
