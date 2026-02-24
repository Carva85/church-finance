"use client";

import { useEffect, useMemo, useState } from "react";

import { API_URL, apiFetch } from "../../lib/api";

type User = { id: number; name: string; email: string; role: string };

type Receipt = {
  id: number;
  dateIncurred: string;
  amount: string;
  description: string;
  reimbursable: boolean;
  status: string;
  fileUrl: string | null;
  submittedByUser: { id: number; name: string; email: string; role: string };
};

export default function ReceiptsPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);

  const [submittedByUserId, setSubmittedByUserId] = useState<number | null>(null);
  const [dateIncurred, setDateIncurred] = useState(() => new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState("0.00");
  const [description, setDescription] = useState("");
  const [reimbursable, setReimbursable] = useState(true);
  const [file, setFile] = useState<File | null>(null);

  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => {
    return (
      submittedByUserId !== null &&
      description.trim().length > 0 &&
      Number.isFinite(Number(amount)) &&
      Number(amount) > 0
    );
  }, [submittedByUserId, description, amount]);

  async function refreshAll() {
    setError(null);
    const [u, r] = await Promise.all([
      apiFetch<User[]>("/api/users"),
      apiFetch<Receipt[]>("/api/receipts")
    ]);
    setUsers(u);
    setReceipts(r);
    if (submittedByUserId === null && u.length) setSubmittedByUserId(u[0]!.id);
  }

  useEffect(() => {
    refreshAll().catch((e) => setError(String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSubmit() {
    if (!canSubmit || submittedByUserId === null) return;
    setError(null);

    const form = new FormData();
    form.append("submittedByUserId", String(submittedByUserId));
    form.append("dateIncurred", new Date(`${dateIncurred}T00:00:00.000Z`).toISOString());
    form.append("amount", amount);
    form.append("description", description);
    form.append("reimbursable", String(reimbursable));
    if (file) form.append("file", file);

    const res = await fetch(`${API_URL}/api/receipts`, { method: "POST", body: form });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`API error ${res.status}: ${text || res.statusText}`);
    }

    setDescription("");
    setAmount("0.00");
    setFile(null);
    await refreshAll();
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Receipts</h1>
      <p>Submit receipts for reimbursement or as proof of expense.</p>

      {error ? (
        <p style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{error}</p>
      ) : null}

      <section style={{ display: "grid", gap: "0.75rem", maxWidth: 720 }}>
        <h2 style={{ marginBottom: 0 }}>New receipt</h2>

        <label>
          Submitted by
          <br />
          <select
            value={submittedByUserId ?? ""}
            onChange={(e) => setSubmittedByUserId(Number(e.target.value))}
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
        </label>

        <label>
          Date incurred
          <br />
          <input
            type="date"
            value={dateIncurred}
            onChange={(e) => setDateIncurred(e.target.value)}
          />
        </label>

        <label>
          Amount
          <br />
          <input value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>

        <label>
          Description
          <br />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{ width: "100%" }}
          />
        </label>

        <label>
          <input
            type="checkbox"
            checked={reimbursable}
            onChange={(e) => setReimbursable(e.target.checked)}
          />{" "}
          Reimbursable
        </label>

        <label>
          File (optional)
          <br />
          <input
            type="file"
            accept="image/*,application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>

        <button onClick={() => onSubmit().catch((e) => setError(String(e)))} disabled={!canSubmit}>
          Submit
        </button>
      </section>

      <hr style={{ margin: "2rem 0" }} />

      <h2>Recent receipts</h2>
      <p>
        For approvals, go to <a href="/receipts-review">Receipts Review</a>.
      </p>
      <ul style={{ display: "grid", gap: "0.5rem" }}>
        {receipts.slice(0, 50).map((r) => (
          <li key={r.id}>
            #{r.id} {new Date(r.dateIncurred).toLocaleDateString()} ${r.amount} — {r.description} [
            {r.status}] (by {r.submittedByUser.name})
            {r.fileUrl ? (
              <>
                {" "}
                <a href={`${API_URL}${r.fileUrl}`} target="_blank" rel="noreferrer">
                  file
                </a>
              </>
            ) : null}
          </li>
        ))}
      </ul>
    </main>
  );
}

