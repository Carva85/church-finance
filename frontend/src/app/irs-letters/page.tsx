"use client";

import { useEffect, useMemo, useState } from "react";

import { API_URL, apiFetch } from "../../lib/api";

type Person = { id: number; firstName: string; lastName: string; email: string | null };

type SummaryRow = {
  person: Person;
  total: number;
  byFund: Record<string, number>;
};

type SummaryResponse = {
  year: number;
  rows: SummaryRow[];
};

export default function IrsLettersPage() {
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [rows, setRows] = useState<SummaryRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const yearOk = useMemo(() => year >= 2000 && year <= 2100, [year]);

  async function refresh() {
    if (!yearOk) return;
    setError(null);
    const data = await apiFetch<SummaryResponse>(`/api/reports/contributions/${year}/summary`);
    setRows(data.rows || []);
  }

  useEffect(() => {
    refresh().catch((e) => setError(String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>IRS Contribution Letters</h1>
      <p>Generate year-end totals and printable letters per contributor.</p>

      {error ? (
        <p style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{error}</p>
      ) : null}

      <section style={{ display: "flex", gap: "0.75rem", alignItems: "end" }}>
        <label>
          Tax year
          <br />
          <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} />
        </label>
        <button onClick={() => refresh().catch((e) => setError(String(e)))} disabled={!yearOk}>
          Load
        </button>
      </section>

      <hr style={{ margin: "2rem 0" }} />

      <h2>Totals</h2>
      {rows.length === 0 ? <p>No contributions found for {year}.</p> : null}
      <ul style={{ display: "grid", gap: "0.5rem" }}>
        {rows.map((r) => (
          <li key={r.person.id}>
            {r.person.firstName} {r.person.lastName} — ${r.total.toFixed(2)}{" "}
            <a
              href={`${API_URL}/api/reports/contributions/${year}/letter/${r.person.id}`}
              target="_blank"
              rel="noreferrer"
              style={{ marginLeft: "0.5rem" }}
            >
              view letter
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}

