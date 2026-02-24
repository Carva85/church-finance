"use client";

import { useEffect, useMemo, useState } from "react";

import { API_URL, apiFetch } from "../../lib/api";

type Account = { id: number; name: string };

type ImportResult = {
  bankImportId: number;
  createdLines: number;
  skippedLines: number;
  createdTransactions: number;
  suggestedTransactions: number;
  detectedColumns: Record<string, string | null | undefined>;
};

export default function BankImportPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => accountId !== null && file !== null, [accountId, file]);

  useEffect(() => {
    apiFetch<Account[]>("/api/accounts")
      .then((a) => {
        setAccounts(a);
        if (a.length) setAccountId(a[0]!.id);
      })
      .catch((e) => setError(String(e)));
  }, []);

  async function onUpload() {
    if (!canSubmit || accountId === null || !file) return;
    setError(null);
    setResult(null);

    const form = new FormData();
    form.append("accountId", String(accountId));
    form.append("file", file);

    const res = await fetch(`${API_URL}/api/bank-imports`, {
      method: "POST",
      body: form
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`API error ${res.status}: ${text || res.statusText}`);
    }
    const json = (await res.json()) as ImportResult;
    setResult(json);
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Bank Import (CSV)</h1>
      <p>
        Upload a bank statement CSV. The system will import transactions and apply{" "}
        classification rules to suggest categories.
      </p>

      {error ? (
        <p style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{error}</p>
      ) : null}

      <section style={{ display: "grid", gap: "0.75rem", maxWidth: 720 }}>
        <label>
          Account
          <br />
          <select
            value={accountId ?? ""}
            onChange={(e) => setAccountId(Number(e.target.value))}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          CSV file
          <br />
          <input type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>

        <button onClick={() => onUpload().catch((e) => setError(String(e)))} disabled={!canSubmit}>
          Upload & Import
        </button>
      </section>

      {result ? (
        <>
          <hr style={{ margin: "2rem 0" }} />
          <h2>Import result</h2>
          <ul>
            <li>Import ID: {result.bankImportId}</li>
            <li>Created lines: {result.createdLines}</li>
            <li>Skipped lines: {result.skippedLines}</li>
            <li>Created transactions: {result.createdTransactions}</li>
            <li>Suggested classifications: {result.suggestedTransactions}</li>
          </ul>
          <p>
            You can review imported transactions in the <a href="/transactions">Transactions</a>{" "}
            screen (suggested ones will show status <code>suggested</code>).
          </p>
        </>
      ) : null}
    </main>
  );
}

