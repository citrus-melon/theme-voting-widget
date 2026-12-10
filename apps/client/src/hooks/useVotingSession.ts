import { useEffect, useState } from "react";
import type {
  AggregateResults,
  ThemeConfiguration,
  ThemeProposal,
  VoterIdentity,
  VoterResponse,
} from "@theme-voting/shared";
import { apiRequest } from "../api.js";
import { getTelegramLaunch } from "../telegram.js";

const SESSION_IDENTITY_KEY = "theme-voting.identity";

function getStoredIdentity(): VoterIdentity | null {
  try {
    const saved = sessionStorage.getItem(SESSION_IDENTITY_KEY);
    return saved ? JSON.parse(saved) as VoterIdentity : null;
  } catch {
    return null;
  }
}

export function useVotingSession() {
  const [telegramLaunch] = useState(getTelegramLaunch);
  const [configuration, setConfiguration] = useState<ThemeConfiguration | null>(null);
  const [loadError, setLoadError] = useState(() =>
    telegramLaunch.isTelegram && !telegramLaunch.initData
      ? "Telegram authentication is missing. Open the voting app using its Telegram invitation button."
      : "",
  );
  const [identity, setIdentity] = useState<VoterIdentity | null>(() =>
    telegramLaunch.isTelegram ? null : getStoredIdentity(),
  );
  const [response, setResponse] = useState<VoterResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    telegramLaunch.webApp?.ready();
  }, [telegramLaunch]);

  useEffect(() => {
    if (!telegramLaunch.isTelegram || !telegramLaunch.initData) return;
    let active = true;
    apiRequest<{ identity?: VoterIdentity; error?: string }>(
      "/api/telegram/auth",
      {
        method: "POST",
        body: JSON.stringify({ initData: telegramLaunch.initData }),
      },
    ).then(({ status, body }) => {
      if (!active) return;
      if (status !== 200 || body.identity?.kind !== "telegram") {
        setLoadError(body.error ?? "Telegram authentication failed.");
        return;
      }
      setIdentity(body.identity);
      setLoadError("");
    }).catch(() => {
      if (active) setLoadError("Could not validate Telegram authentication.");
    });
    return () => {
      active = false;
    };
  }, [telegramLaunch]);

  useEffect(() => {
    let active = true;
    apiRequest<ThemeConfiguration>("/api/config")
      .then(({ status, body }) => {
        if (!active) return;
        if (status !== 200) throw new Error("Could not load theme configuration");
        setConfiguration(body);
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Could not load theme configuration");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!identity || !configuration) return;
    let active = true;
    const identifier = encodeURIComponent(identity.identifier);
    const headers = identity.kind === "telegram"
      ? { "x-telegram-init-data": telegramLaunch.initData }
      : undefined;
    apiRequest<VoterResponse | { error: string }>(
      `/api/responses/${identity.kind}/${identifier}`,
      headers ? { headers } : undefined,
    ).then(({ status, body }) => {
      if (!active) return;
      if (status === 200) {
        setResponse(body as VoterResponse);
      } else if (status === 404) {
        setResponse(null);
      } else {
        setSaveError(configuration.strings.loadResponseError);
      }
    }).catch(() => {
      if (active) setSaveError(configuration.strings.loadResponseError);
    });
    return () => {
      active = false;
    };
  }, [configuration, identity, telegramLaunch]);

  async function beginNameSession(name: string): Promise<boolean> {
    const nextIdentity: VoterIdentity = { kind: "name", identifier: name };
    setIdentity(nextIdentity);
    setSaveError("");
    try {
      sessionStorage.setItem(SESSION_IDENTITY_KEY, JSON.stringify(nextIdentity));
    } catch {
      // Browser-session persistence is a convenience; voting can continue in memory.
    }
    try {
      const identifier = encodeURIComponent(name);
      const existing = await apiRequest<VoterResponse | { error: string }>(
        `/api/responses/name/${identifier}`,
      );
      if (existing.status === 200) {
        setResponse(existing.body as VoterResponse);
      } else if (existing.status === 404) {
        const created = await apiRequest<VoterResponse>(
          `/api/responses/name/${identifier}`,
          { method: "PUT", body: JSON.stringify({ proposals: [], completed: false }) },
        );
        if (created.status !== 200) {
          setSaveError(configuration?.strings.createResponseError ??
            "Could not create your response. Please try again.");
          return false;
        }
        setResponse(created.body);
      } else {
        setSaveError(configuration?.strings.loadResponseError ??
          "Could not load your saved response");
        return false;
      }
      return true;
    } catch {
      setSaveError(configuration?.strings.loadResponseError ??
        "Could not load your saved response");
      return false;
    }
  }

  async function saveProposals(
    proposals: readonly ThemeProposal[],
    completed?: boolean,
  ): Promise<boolean> {
    if (!identity) return false;
    setSaving(true);
    setSaveError("");
    const identifier = encodeURIComponent(identity.identifier);
    const body: { proposals: readonly ThemeProposal[]; completed?: boolean } = { proposals };
    if (completed !== undefined) body.completed = completed;
    const headers = identity.kind === "telegram"
      ? { "x-telegram-init-data": telegramLaunch.initData }
      : undefined;
    const result = await apiRequest<VoterResponse>(
      `/api/responses/${identity.kind}/${identifier}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
        ...(headers ? { headers } : {}),
      },
    ).catch(() => null);
    setSaving(false);
    if (!result || result.status !== 200) {
      setSaveError(configuration?.strings.saveResponseError ??
        "Your change could not be saved. Check your connection and try again.");
      return false;
    }
    setResponse(result.body);
    return true;
  }

  async function loadAggregateResults(): Promise<AggregateResults | null> {
    if (!identity) return null;
    const identifier = encodeURIComponent(identity.identifier);
    const headers = identity.kind === "telegram"
      ? { "x-telegram-init-data": telegramLaunch.initData }
      : undefined;
    const result = await apiRequest<AggregateResults | { error: string }>(
      `/api/results/${identity.kind}/${identifier}`,
      headers ? { headers } : undefined,
    ).catch(() => null);
    if (!result || result.status !== 200) return null;
    return result.body as AggregateResults;
  }

  return {
    configuration,
    identity,
    response,
    saving,
    loadError,
    saveError,
    beginNameSession,
    saveProposals,
    loadAggregateResults,
  };
}
