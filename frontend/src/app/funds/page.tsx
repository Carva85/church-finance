"use client";

import { useEffect, useMemo, useState } from "react";

import { apiFetch } from "../../lib/api";

type Fund = {
  id: number;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
};

export default function FundsPage() {
  const [funds, setFunds] = useState<Fund[]>([]);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => name.trim().length > 0 && code.trim().length > 0, [name, code]);

  async function refresh() {
    setError(null);
    const data = await apiFetch<Fund[]>("/api/funds");
    setFunds(data);
  }

  useEffect(() => {
    refresh().catch((e) => setError(String(e)));
  }, []);

  async function onCreate() {
    if (!canSubmit) return;
    setError(null);
    await apiFetch<Fund>("/api/funds", {
      method: "POST",
      body: JSON.stringify({ name, code })
    });
    setName("");
    setCode("");
    await refresh();
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Funds / Projects</h1>
      <p>Optional buckets like Building Fund or Missions.</p>

      {error ? (
        <p style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{error}</p>
      ) : null}

      <section style={{ display: "grid", gap: "0.75rem", maxWidth: 520 }}>
        <h2 style={{ marginBottom: 0 }}>New fund</h2>
        <label>
          Name
          <br />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ width: "100%" }}
          />
        </label>

        <label>
          Code
          <br />
          <input value={code} onChange={(e) => setCode(e.target.value)} />
        </label>

        <button onClick={onCreate} disabled={!canSubmit}>
          Create
        </button>
      </section>

      <hr style={{ margin: "2rem 0" }} />

      <h2>Existing funds</h2>
      <ul>
        {funds.map((f) => (
          <li key={f.id}>
            #{f.id} {f.name} ({f.code}) {f.isActive ? "" : "(inactive)"}
          </li>
        ))}
      </ul>
    </main>
  );
}

