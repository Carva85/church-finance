"use client";

import { useEffect, useMemo, useState } from "react";

import { apiFetch } from "../../lib/api";

type Person = { id: number; firstName: string; lastName: string };
type Fund = { id: number; name: string };
type Transaction = { id: number; date: string; amount: string; direction: string; description: string };

type Contribution = {
  id: number;
  amount: string;
  type: string;
  person: Person;
  fund: Fund | null;
  transaction: Transaction;
};

export default function ContributionsPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [funds, setFunds] = useState<Fund[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);

  const [personId, setPersonId] = useState<number | null>(null);
  const [transactionId, setTransactionId] = useState<number | null>(null);
  const [amount, setAmount] = useState("0.00");
  const [type, setType] = useState("donation");
  const [fundId, setFundId] = useState<number | null>(null);

  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(
    () => personId !== null && transactionId !== null && Number(amount) > 0 && type.trim().length > 0,
    [personId, transactionId, amount, type]
  );

  async function refreshAll() {
    setError(null);
    const [p, f, t, c] = await Promise.all([
      apiFetch<Person[]>("/api/people"),
      apiFetch<Fund[]>("/api/funds"),
      apiFetch<any[]>("/api/transactions"),
      apiFetch<Contribution[]>("/api/contributions")
    ]);
    setPeople(p);
    setFunds(f);
    setTransactions(
      (t as Transaction[]).filter((x) => x.direction === "income").slice(0, 200)
    );
    setContributions(c);

    if (personId === null && p.length) setPersonId(p[0]!.id);
    if (transactionId === null && t.length) setTransactionId((t as any[])[0]!.id);
  }

  useEffect(() => {
    refreshAll().catch((e) => setError(String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onCreate() {
    if (!canSubmit || personId === null || transactionId === null) return;
    setError(null);
    await apiFetch<Contribution>("/api/contributions", {
      method: "POST",
      body: JSON.stringify({
        personId,
        transactionId,
        amount,
        type,
        fundId
      })
    });
    setAmount("0.00");
    await refreshAll();
  }

  async function onDelete(id: number) {
    setError(null);
    await apiFetch(`/api/contributions/${id}`, { method: "DELETE" });
    await refreshAll();
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Contributions</h1>
      <p>Link income transactions to people for IRS letters.</p>

      {error ? (
        <p style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{error}</p>
      ) : null}

      <section style={{ display: "grid", gap: "0.75rem", maxWidth: 820 }}>
        <h2 style={{ marginBottom: 0 }}>New contribution link</h2>

        <label>
          Person
          <br />
          <select value={personId ?? ""} onChange={(e) => setPersonId(Number(e.target.value))}>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.firstName} {p.lastName}
              </option>
            ))}
          </select>
        </label>

        <label>
          Income transaction
          <br />
          <select
            value={transactionId ?? ""}
            onChange={(e) => setTransactionId(Number(e.target.value))}
          >
            {transactions.map((t) => (
              <option key={t.id} value={t.id}>
                #{t.id} {new Date(t.date).toLocaleDateString()} ${t.amount} — {t.description}
              </option>
            ))}
          </select>
        </label>

        <label>
          Amount
          <br />
          <input value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>

        <label>
          Type (e.g. tithe, offering, donation)
          <br />
          <input value={type} onChange={(e) => setType(e.target.value)} />
        </label>

        <label>
          Fund (optional)
          <br />
          <select value={fundId ?? ""} onChange={(e) => setFundId(e.target.value ? Number(e.target.value) : null)}>
            <option value="">(none)</option>
            {funds.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>

        <button onClick={onCreate} disabled={!canSubmit}>
          Link
        </button>
      </section>

      <hr style={{ margin: "2rem 0" }} />

      <h2>Existing links</h2>
      <ul style={{ display: "grid", gap: "0.5rem" }}>
        {contributions.slice(0, 200).map((c) => (
          <li key={c.id}>
            #{c.id} {c.person.firstName} {c.person.lastName} — ${c.amount} ({c.type}) — txn #{c.transaction.id}
            <button onClick={() => onDelete(c.id)} style={{ marginLeft: "0.75rem" }}>
              delete
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}

