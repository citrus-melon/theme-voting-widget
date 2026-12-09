import { useEffect, useRef, useState } from "react";
import type {
  ThemeConfiguration,
  ThemeProposal,
  VoterIdentity,
  VoterResponse,
} from "@theme-voting/shared";
import { apiRequest } from "../api.js";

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
  const [configuration, setConfiguration] = useState<ThemeConfiguration | null>(null);
  const [loadError, setLoadError] = useState("");
  const [identity, setIdentity] = useState<VoterIdentity | null>(getStoredIdentity);
  const [response, setResponse] = useState<VoterResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const initialIdentity = useRef(identity);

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
    const savedIdentity = initialIdentity.current;
    if (!savedIdentity || !configuration) return;
    let active = true;
    const identifier = encodeURIComponent(savedIdentity.identifier);
    apiRequest<VoterResponse | { error: string }>(
      `/api/responses/${savedIdentity.kind}/${identifier}`,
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
  }, [configuration]);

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
    const result = await apiRequest<VoterResponse>(
      `/api/responses/${identity.kind}/${identifier}`,
      { method: "PATCH", body: JSON.stringify(body) },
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

  return {
    configuration,
    identity,
    response,
    saving,
    loadError,
    saveError,
    beginNameSession,
    saveProposals,
  };
}
