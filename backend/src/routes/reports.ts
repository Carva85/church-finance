import { Router } from "express";

import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";

export const reportsRouter = Router();

function envOr(name: string, fallback: string) {
  return process.env[name] && String(process.env[name]).trim()
    ? String(process.env[name]).trim()
    : fallback;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

reportsRouter.get(
  "/contributions/:year/summary",
  asyncHandler(async (req, res) => {
    const year = Number(req.params.year);
    if (!Number.isFinite(year) || year < 2000 || year > 2100) throw new HttpError(400, "Invalid year");

    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year + 1, 0, 1));

    const contributions = await prisma.contribution.findMany({
      where: {
        transaction: { date: { gte: start, lt: end } }
      },
      include: {
        person: true,
        fund: true
      }
    });

    const byPerson = new Map<
      number,
      {
        person: any;
        total: number;
        byFund: Record<string, number>;
      }
    >();

    for (const c of contributions) {
      const personId = c.personId;
      const amount = Number(String(c.amount));
      const fundName = c.fund?.name || "General";

      const existing = byPerson.get(personId);
      if (!existing) {
        byPerson.set(personId, { person: c.person, total: 0, byFund: {} });
      }
      const row = byPerson.get(personId)!;
      row.total += amount;
      row.byFund[fundName] = (row.byFund[fundName] || 0) + amount;
    }

    const rows = Array.from(byPerson.values())
      .map((r) => ({
        person: r.person,
        total: r.total,
        byFund: r.byFund
      }))
      .sort((a, b) => (a.person.lastName || "").localeCompare(b.person.lastName || ""));

    res.json({ year, start, end, rows });
  })
);

reportsRouter.get(
  "/contributions/:year/letter/:personId",
  asyncHandler(async (req, res) => {
    const year = Number(req.params.year);
    const personId = Number(req.params.personId);
    if (!Number.isFinite(year) || year < 2000 || year > 2100) throw new HttpError(400, "Invalid year");
    if (!Number.isFinite(personId)) throw new HttpError(400, "Invalid personId");

    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year + 1, 0, 1));

    const person = await prisma.person.findUnique({ where: { id: personId } });
    if (!person) throw new HttpError(404, "Person not found");

    const contributions = await prisma.contribution.findMany({
      where: {
        personId,
        transaction: { date: { gte: start, lt: end } }
      },
      include: { fund: true }
    });

    const byFund: Record<string, number> = {};
    let total = 0;
    for (const c of contributions) {
      const amount = Number(String(c.amount));
      total += amount;
      const fundName = c.fund?.name || "General";
      byFund[fundName] = (byFund[fundName] || 0) + amount;
    }

    const churchName = envOr("CHURCH_NAME", "Your Church");
    const churchAddress = envOr("CHURCH_ADDRESS", "Church Address").split("\\n");
    const today = new Date().toLocaleDateString("en-US");

    const personName = `${person.firstName} ${person.lastName}`.trim();
    const personAddress = [
      person.addressLine1,
      person.addressLine2,
      [person.city, person.state, person.postalCode].filter(Boolean).join(", "),
      person.country
    ].filter(Boolean) as string[];

    const breakdownRows = Object.entries(byFund)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([fund, amt]) => `<tr><td>${fund}</td><td style="text-align:right">${formatUsd(amt)}</td></tr>`)
      .join("");

    const breakdownTable =
      Object.keys(byFund).length > 1
        ? `
      <h3>Breakdown</h3>
      <table style="border-collapse:collapse; width: 100%; max-width: 520px">
        <thead>
          <tr>
            <th style="text-align:left; border-bottom:1px solid #ccc; padding:6px 0">Fund</th>
            <th style="text-align:right; border-bottom:1px solid #ccc; padding:6px 0">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${breakdownRows}
        </tbody>
      </table>
      `
        : "";

    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${churchName} - Contribution Statement ${year}</title>
    <style>
      body { font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; padding: 32px; }
      @media print { body { padding: 0; } }
      .header { margin-bottom: 24px; }
      .muted { color: #555; }
    </style>
  </head>
  <body>
    <div class="header">
      <div style="font-weight:700; font-size: 18px;">${churchName}</div>
      <div class="muted">${churchAddress.map((l) => `${l}<br/>`).join("")}</div>
      <div class="muted">Date: ${today}</div>
    </div>

    <div style="margin-bottom: 18px;">
      <div style="font-weight:600;">${personName}</div>
      <div class="muted">${personAddress.map((l) => `${l}<br/>`).join("")}</div>
    </div>

    <p>
      This letter acknowledges charitable contributions received by <strong>${churchName}</strong> during the ${year} tax year.
    </p>

    <p>
      <strong>Total contributions:</strong> ${formatUsd(total)}
    </p>

    ${breakdownTable}

    <p class="muted" style="margin-top: 22px;">
      No goods or services were provided in exchange for these contributions, other than intangible religious benefits.
    </p>
  </body>
</html>`;

    res.setHeader("content-type", "text/html; charset=utf-8");
    res.send(html);
  })
);

