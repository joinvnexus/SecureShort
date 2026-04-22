"use client";

import { useMemo, useState } from "react";

type Props = { authed: boolean };

type CreatePayload = {
  url: string;
  code?: string;
  expiresAt?: string;
  maxClicks?: number;
};

export function AdminClient({ authed }: Props) {
  const [isAuthed, setIsAuthed] = useState(authed);
  const [password, setPassword] = useState("");
  const [url, setUrl] = useState("");
  const [code, setCode] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [maxClicks, setMaxClicks] = useState("");
  const [lookupCode, setLookupCode] = useState("");
  const [result, setResult] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const origin = useMemo(() => {
    if (typeof window === "undefined") return "";
    return window.location.origin;
  }, []);

  async function login() {
    setBusy(true);
    setError(null);
    try {
      const resp = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json: unknown = await resp.json().catch(() => ({}));
      const err =
        typeof json === "object" && json && "error" in json
          ? String((json as { error: unknown }).error)
          : null;
      if (!resp.ok) throw new Error(err ?? "Login failed");
      setIsAuthed(true);
      setPassword("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setError(null);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      setIsAuthed(false);
      setResult(null);
    } finally {
      setBusy(false);
    }
  }

  async function createLink() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const payload: CreatePayload = { url };
      if (code.trim()) payload.code = code.trim();
      if (expiresAt.trim()) payload.expiresAt = new Date(expiresAt).toISOString();
      if (maxClicks.trim()) payload.maxClicks = Number(maxClicks);

      const resp = await fetch("/api/links", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json: unknown = await resp.json().catch(() => ({}));
      const err =
        typeof json === "object" && json && "error" in json
          ? String((json as { error: unknown }).error)
          : null;
      if (!resp.ok) throw new Error(err ?? "Create failed");

      const codeFromResp =
        typeof json === "object" && json && "code" in json
          ? String((json as { code: unknown }).code)
          : "";
      const shortUrl =
        codeFromResp && origin ? `${origin}/${codeFromResp}` : undefined;

      setResult(
        typeof json === "object" && json
          ? { ...(json as Record<string, unknown>), shortUrl }
          : json,
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  async function lookup() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const c = lookupCode.trim();
      const resp = await fetch(`/api/links/${encodeURIComponent(c)}`);
      const json: unknown = await resp.json().catch(() => ({}));
      const err =
        typeof json === "object" && json && "error" in json
          ? String((json as { error: unknown }).error)
          : null;
      if (!resp.ok) throw new Error(err ?? "Lookup failed");
      setResult(json);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Lookup failed");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const c = lookupCode.trim();
      const resp = await fetch(`/api/links/${encodeURIComponent(c)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ disabled: true }),
      });
      const json: unknown = await resp.json().catch(() => ({}));
      const err =
        typeof json === "object" && json && "error" in json
          ? String((json as { error: unknown }).error)
          : null;
      if (!resp.ok) throw new Error(err ?? "Disable failed");
      setResult(json);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Disable failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-center justify-between">
        <div className="flex flex-col">
          <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
          <p className="text-sm text-zinc-600">
            Create and disable short links.
          </p>
        </div>
        {isAuthed ? (
          <button
            className="rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50 disabled:opacity-50"
            onClick={logout}
            disabled={busy}
          >
            Log out
          </button>
        ) : null}
      </header>

      {!isAuthed ? (
        <section className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-medium">Sign in</h2>
          <div className="mt-4 flex gap-3">
            <input
              className="w-full rounded-lg border px-3 py-2"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin password"
            />
            <button
              className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              onClick={login}
              disabled={busy || !password.trim()}
            >
              Sign in
            </button>
          </div>
          <p className="mt-2 text-xs text-zinc-500">
            Requires `ADMIN_UI_PASSWORD` and `ADMIN_COOKIE_SECRET` env vars.
          </p>
        </section>
      ) : (
        <>
          <section className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-medium">Create link</h2>
            <div className="mt-4 flex flex-col gap-3">
              <input
                className="w-full rounded-lg border px-3 py-2"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Destination URL (https://...)"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  className="w-full rounded-lg border px-3 py-2"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Custom code (optional)"
                />
                <input
                  className="w-full rounded-lg border px-3 py-2"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  placeholder="Expires (optional, ISO or date)"
                />
                <input
                  className="w-full rounded-lg border px-3 py-2"
                  value={maxClicks}
                  onChange={(e) => setMaxClicks(e.target.value)}
                  placeholder="Max clicks (optional)"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                  onClick={createLink}
                  disabled={busy || !url.trim()}
                >
                  Create
                </button>
                <p className="text-xs text-zinc-500">
                  If Turnstile is enabled, add it to this UI next.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-medium">Lookup / disable</h2>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                className="w-full rounded-lg border px-3 py-2"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="Code (e.g., Ab12CdEf)"
              />
              <div className="flex gap-3">
                <button
                  className="rounded-lg border px-4 py-2 text-sm hover:bg-zinc-50 disabled:opacity-50"
                  onClick={lookup}
                  disabled={busy || !lookupCode.trim()}
                >
                  Lookup
                </button>
                <button
                  className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
                  onClick={disable}
                  disabled={busy || !lookupCode.trim()}
                >
                  Disable
                </button>
              </div>
            </div>
          </section>
        </>
      )}

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      {result ? (
        <pre className="overflow-auto rounded-xl border bg-zinc-950 p-4 text-xs text-zinc-50">
          {JSON.stringify(result, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}

