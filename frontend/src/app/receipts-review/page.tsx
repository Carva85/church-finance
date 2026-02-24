"use client";

import { useEffect, useMemo, useState } from "react";

import { apiFetch } from "../../lib/api";

type Account = { id: number; name: string };
type Category = { id: number; name: string; type: "income" | "expense" | "transfer" | "other" };
type Fund = { id: number; name: string };

type Receipt = {
  id: number;
  dateIncurred: string;
  amount: string;
  description: string;
  reimbursable: boolean;
  status: string;
  submittedByUser: { id: number; name: string; email: string; role: string };
};

export default function ReceiptsReviewPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [funds, setFunds] = useState<Fund[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [accountId, setAccountId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [fundId, setFundId] = useState<number | null>(null);

  const canApprove = useMemo(() => accountId !== null && categoryId !== null, [accountId, categoryId]);

  async function refreshAll() {
    setError(null);
    const [a, c, f, r] = await Promise.all([
      apiFetch<Account[]>("/api/accounts"),
      apiFetch<Category[]>("/api/categories"),
      apiFetch<Fund[]>("/api/funds"),
      apiFetch<Receipt[]>("/api/receipts?status=pending")
    ]);
    setAccounts(a);
    setCategories(c);
    setFunds(f);
    setReceipts(r);
    if (accountId === null && a.length) setAccountId(a[0]!.id);
    if (categoryId === null && c.length) setCategoryId(c[0]!.id);
  }

  useEffect(() => {
    refreshAll().catch((e) => setError(String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function approve(receiptId: number) {
    if (!canApprove || accountId === null || categoryId === null) return;
    setError(null);
    await apiFetch(`/api/receipts/${receiptId}/approve`, {
      method: "POST",
      body: JSON.stringify({
        mode: "create",
        accountId,
        categoryId,
        fundId
      })
    });
    await refreshAll();
  }

  async function reject(receiptId: number) {
    setError(null);
    await apiFetch(`/api/receipts/${receiptId}/reject`, { method: "POST", body: JSON.stringify({}) });
    await refreshAll();
  }

  async function proofOnly(receiptId: number) {
    setError(null);
    await apiFetch(`/api/receipts/${receiptId}/proof-only`, { method: "POST", body: JSON.stringify({}) });
    await refreshAll();
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Receipts Review</h1>
      <p>Approve, reject, or mark proof-only. Approving creates an expense transaction.</p>

      {error ? (
        <p style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{error}</p>
      ) : null}

      <section style={{ display: "grid", gap: "0.75rem", maxWidth: 820 }}>
        <h2 style={{ marginBottom: 0 }}>Approval defaults</h2>
        <label>
          Expense account
          <br />
          <select value={accountId ?? ""} onChange={(e) => setAccountId(Number(e.target.value))}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Category
          <br />
          <select value={categoryId ?? ""} onChange={(e) => setCategoryId(Number(e.target.value))}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type})
              </option>
            ))}
          </select>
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
      </section>

      <hr style={{ margin: "2rem 0" }} />

      <h2>Pending receipts</h2>
      {receipts.length === 0 ? <p>No pending receipts.</p> : null}
      <ul style={{ display: "grid", gap: "0.75rem" }}>
        {receipts.map((r) => (
          <li key={r.id} style={{ border: "1px solid #ddd", padding: "0.75rem", borderRadius: 8 }}>
            <div>
              <strong>#{r.id}</strong> {new Date(r.dateIncurred).toLocaleDateString()} — ${r.amount} — {r.description}
            </div>
            <div style={{ color: "#555" }}>
              Submitted by {r.submittedByUser.name} ({r.submittedByUser.email}) · reimbursable:{" "}
              {r.reimbursable ? "yes" : "no"}
            </div>
            <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
              <button onClick={() => approve(r.id)} disabled={!canApprove}>
                Approve & create transaction
              </button>
              <button onClick={() => proofOnly(r.id)}>Mark proof-only</button>
              <button onClick={() => reject(r.id)}>Reject</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}

