import { Router } from "express";
import multer from "multer";
import { parse } from "csv-parse/sync";
import crypto from "node:crypto";
import { z } from "zod";

import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";
import {
  ClassificationSource,
  Direction,
  TransactionStatus
} from "../generated/prisma/client/client";

export const bankImportsRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }
});

const importRequestSchema = z.object({
  accountId: z.coerce.number().int().positive(),
  format: z.string().optional(),
  dateColumn: z.string().optional(),
  descriptionColumn: z.string().optional(),
  amountColumn: z.string().optional(),
  debitColumn: z.string().optional(),
  creditColumn: z.string().optional()
});

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase();
}

function guessColumn(headers: string[], patterns: RegExp[]): string | undefined {
  const normalized = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));
  for (const p of patterns) {
    const hit = normalized.find((h) => p.test(h.norm));
    if (hit) return hit.raw;
  }
  return undefined;
}

function parseMoney(raw: unknown): number {
  if (raw === null || raw === undefined) return 0;
  const s = String(raw).trim();
  if (!s) return 0;

  // supports: -123.45, (123.45), 1,234.56, $123.45
  const neg = s.startsWith("(") && s.endsWith(")");
  const cleaned = s
    .replace(/[()]/g, "")
    .replace(/[^0-9.,-]/g, "")
    .replace(/,/g, "");
  const n = Number(cleaned);
  if (Number.isNaN(n)) return 0;
  return neg ? -Math.abs(n) : n;
}

function parseDateLoose(raw: unknown): Date {
  const s = String(raw ?? "").trim();
  const direct = Date.parse(s);
  if (!Number.isNaN(direct)) return new Date(direct);

  // fallback: MM/DD/YYYY or MM/DD/YY
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (m) {
    const mm = Number(m[1]);
    const dd = Number(m[2]);
    const yyyy = Number(m[3].length === 2 ? `20${m[3]}` : m[3]);
    return new Date(Date.UTC(yyyy, mm - 1, dd));
  }

  throw new HttpError(400, `Unrecognized date format: "${s}"`);
}

function sha256(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

async function suggestClassification(args: {
  description: string;
  direction: Direction;
  accountId: number;
}) {
  const rules = await prisma.classificationRule.findMany({
    where: {
      isActive: true,
      direction: args.direction,
      OR: [{ appliesToAccountId: null }, { appliesToAccountId: args.accountId }]
    },
    orderBy: [{ priority: "desc" }, { id: "asc" }]
  });

  const desc = args.description;

  for (const rule of rules) {
    const pattern = rule.pattern.trim();
    if (!pattern) continue;

    let matched = false;
    if (pattern.startsWith("/") && pattern.lastIndexOf("/") > 0) {
      const lastSlash = pattern.lastIndexOf("/");
      const body = pattern.slice(1, lastSlash);
      const flags = pattern.slice(lastSlash + 1) || "i";
      try {
        const re = new RegExp(body, flags);
        matched = re.test(desc);
      } catch {
        matched = desc.toLowerCase().includes(pattern.toLowerCase());
      }
    } else {
      matched = desc.toLowerCase().includes(pattern.toLowerCase());
    }

    if (matched) return rule;
  }

  return null;
}

bankImportsRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const imports = await prisma.bankImport.findMany({
      orderBy: [{ importedAt: "desc" }, { id: "desc" }]
    });
    res.json(imports);
  })
);

bankImportsRouter.post(
  "/",
  upload.single("file"),
  asyncHandler(async (req, res) => {
    const parsed = importRequestSchema.parse(req.body);

    if (!req.file) throw new HttpError(400, "Missing file upload (field: file)");
    const csvText = req.file.buffer.toString("utf8");

    const records: Record<string, unknown>[] = parse(csvText, {
      columns: true,
      skip_empty_lines: true,
      relax_column_count: true,
      trim: true
    });

    if (!records.length) throw new HttpError(400, "No CSV records found");

    const headers = Object.keys(records[0] || {});
    const dateColumn =
      parsed.dateColumn ||
      guessColumn(headers, [/^date$/, /posting date/, /transaction date/]);
    const descriptionColumn =
      parsed.descriptionColumn ||
      guessColumn(headers, [/description/, /memo/, /narration/, /details/]);
    const amountColumn =
      parsed.amountColumn || guessColumn(headers, [/^amount$/, /amount \(/, /value/, /amt/]);
    const debitColumn =
      parsed.debitColumn || guessColumn(headers, [/debit/, /withdrawal/, /outflow/, /paid out/]);
    const creditColumn =
      parsed.creditColumn || guessColumn(headers, [/credit/, /deposit/, /inflow/, /paid in/]);

    if (!dateColumn || !descriptionColumn) {
      throw new HttpError(400, "Could not detect date/description columns", {
        headers,
        detected: { dateColumn, descriptionColumn, amountColumn, debitColumn, creditColumn }
      });
    }
    if (!amountColumn && !(debitColumn && creditColumn)) {
      throw new HttpError(400, "Could not detect amount column (or debit+credit columns)", {
        headers,
        detected: { amountColumn, debitColumn, creditColumn }
      });
    }

    const bankImport = await prisma.bankImport.create({
      data: {
        accountId: parsed.accountId,
        fileName: req.file.originalname || "bank.csv",
        format: parsed.format || "csv_generic",
        status: "processing"
      }
    });

    let createdLines = 0;
    let skippedLines = 0;
    let createdTransactions = 0;
    let suggestedTransactions = 0;

    for (const row of records) {
      const rawDate = String(row[dateColumn] ?? "").trim();
      const rawDescription = String(row[descriptionColumn] ?? "").trim();
      if (!rawDate || !rawDescription) {
        skippedLines += 1;
        continue;
      }

      const date = parseDateLoose(rawDate);

      const signedAmount = amountColumn
        ? parseMoney(row[amountColumn])
        : parseMoney(row[creditColumn!]) - parseMoney(row[debitColumn!]);

      if (!signedAmount || Number.isNaN(signedAmount)) {
        skippedLines += 1;
        continue;
      }

      const direction: Direction = signedAmount >= 0 ? Direction.income : Direction.expense;
      const absAmount = Math.abs(signedAmount);

      const key = sha256(
        `${parsed.accountId}|${date.toISOString().slice(0, 10)}|${rawDescription}|${signedAmount}`
      );

      const existing = await prisma.transaction.findFirst({
        where: { accountId: parsed.accountId, externalReference: key }
      });
      if (existing) {
        skippedLines += 1;
        continue;
      }

      try {
        await prisma.bankLine.create({
          data: {
            bankImportId: bankImport.id,
            rawDate,
            rawDescription,
            rawAmount: String(signedAmount),
            hashedKey: key
          }
        });
      } catch {
        skippedLines += 1;
        continue;
      }

      createdLines += 1;

      const txn = await prisma.transaction.create({
        data: {
          accountId: parsed.accountId,
          date,
          amount: absAmount.toFixed(2),
          direction,
          description: rawDescription,
          externalReference: key,
          status: TransactionStatus.imported
        }
      });
      createdTransactions += 1;

      await prisma.bankLine.update({
        where: { hashedKey: key },
        data: { matchedTransactionId: txn.id }
      });

      const rule = await suggestClassification({
        description: rawDescription,
        direction,
        accountId: parsed.accountId
      });

      if (rule) {
        await prisma.transactionClassification.create({
          data: {
            transactionId: txn.id,
            categoryId: rule.defaultCategoryId,
            fundId: rule.defaultFundId ?? undefined,
            source: ClassificationSource.rule
          }
        });
        await prisma.transaction.update({
          where: { id: txn.id },
          data: { status: TransactionStatus.suggested }
        });
        suggestedTransactions += 1;
      }
    }

    await prisma.bankImport.update({
      where: { id: bankImport.id },
      data: { status: "completed" }
    });

    res.status(201).json({
      bankImportId: bankImport.id,
      createdLines,
      skippedLines,
      createdTransactions,
      suggestedTransactions,
      detectedColumns: { dateColumn, descriptionColumn, amountColumn, debitColumn, creditColumn }
    });
  })
);

bankImportsRouter.get(
  "/:id/transactions",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");

    const lines = await prisma.bankLine.findMany({
      where: { bankImportId: id },
      orderBy: { id: "asc" }
    });
    const txnIds = lines
      .map((l: { matchedTransactionId: number | null }) => l.matchedTransactionId)
      .filter((v: number | null): v is number => v !== null);

    const transactions = await prisma.transaction.findMany({
      where: { id: { in: txnIds } },
      include: { classifications: { include: { category: true, fund: true } } },
      orderBy: [{ date: "desc" }, { id: "desc" }]
    });

    res.json({ lines, transactions });
  })
);

