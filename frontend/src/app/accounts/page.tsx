"use client";

import { useEffect, useMemo, useState } from "react";

import { apiFetch } from "../../lib/api";

type Account = {
  id: number;
  name: string;
  type: "bank" | "cash" | "credit_card" | "other";
  currency: string;
  isActive: boolean;
};

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [name, setName] = useState("");
  const [type, setType] = useState<Account["type"]>("bank");
  const [currency, setCurrency] = useState("USD");
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => name.trim().length > 0, [name]);

  async function refresh() {
    setError(null);
    const data = await apiFetch<Account[]>("/api/accounts");
    setAccounts(data);
  }

  useEffect(() => {
    refresh().catch((e) => setError(String(e)));
  }, []);

  async function onCreate() {
    if (!canSubmit) return;
    setError(null);
    await apiFetch<Account>("/api/accounts", {
      method: "POST",
      body: JSON.stringify({ name, type, currency })
    });
    setName("");
    await refresh();
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Accounts</h1>
      <p>Create and manage bank/cash accounts.</p>

      {error ? (
        <p style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{error}</p>
      ) : null}

      <section style={{ display: "grid", gap: "0.75rem", maxWidth: 520 }}>
        <h2 style={{ marginBottom: 0 }}>New account</h2>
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
          Type
          <br />
          <select value={type} onChange={(e) => setType(e.target.value as Account["type"])}>
            <option value="bank">bank</option>
            <option value="cash">cash</option>
            <option value="credit_card">credit_card</option>
            <option value="other">other</option>
          </select>
        </label>

        <label>
          Currency (3-letter)
          <br />
          <input
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase().slice(0, 3))}
          />
        </label>

        <button onClick={onCreate} disabled={!canSubmit}>
          Create
        </button>
      </section>

      <hr style={{ margin: "2rem 0" }} />

      <h2>Existing accounts</h2>
      <ul>
        {accounts.map((a) => (
          <li key={a.id}>
            #{a.id} {a.name} ({a.type}, {a.currency}) {a.isActive ? "" : "(inactive)"}
          </li>
        ))}
      </ul>
    </main>
  );
}

