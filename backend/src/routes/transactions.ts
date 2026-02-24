import { Router } from "express";
import { z } from "zod";

import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";
import {
  ClassificationSource,
  Direction,
  TransactionStatus
} from "../generated/prisma/client/client";

export const transactionsRouter = Router();

const isoDateString = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date");

const transactionCreateSchema = z.object({
  accountId: z.number().int().positive(),
  date: isoDateString,
  amount: z.union([z.number(), z.string()]),
  direction: z.nativeEnum(Direction),
  description: z.string().min(1),
  externalReference: z.string().nullable().optional(),
  status: z.nativeEnum(TransactionStatus).optional(),
  classification: z
    .object({
      categoryId: z.number().int().positive(),
      fundId: z.number().int().positive().nullable().optional(),
      notes: z.string().nullable().optional()
    })
    .optional()
});

const transactionUpdateSchema = transactionCreateSchema
  .omit({ classification: true })
  .partial();

transactionsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const accountId = req.query.accountId ? Number(req.query.accountId) : undefined;
    const status = req.query.status
      ? (String(req.query.status) as TransactionStatus)
      : undefined;

    const txns = await prisma.transaction.findMany({
      where: {
        ...(Number.isFinite(accountId) ? { accountId } : {}),
        ...(status ? { status } : {})
      },
      include: {
        classifications: { include: { category: true, fund: true } }
      },
      orderBy: [{ date: "desc" }, { id: "desc" }]
    });

    res.json(txns);
  })
);

transactionsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = transactionCreateSchema.parse(req.body);

    const created = await prisma.transaction.create({
      data: {
        accountId: input.accountId,
        date: new Date(input.date),
        amount: typeof input.amount === "number" ? input.amount.toFixed(2) : input.amount,
        direction: input.direction,
        description: input.description,
        externalReference: input.externalReference ?? undefined,
        status: input.status ?? TransactionStatus.confirmed,
        classifications: input.classification
          ? {
              create: {
                categoryId: input.classification.categoryId,
                fundId: input.classification.fundId ?? undefined,
                notes: input.classification.notes ?? undefined,
                source: ClassificationSource.manual
              }
            }
          : undefined
      },
      include: {
        classifications: { include: { category: true, fund: true } }
      }
    });

    res.status(201).json(created);
  })
);

transactionsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");

    const txn = await prisma.transaction.findUnique({
      where: { id },
      include: { classifications: { include: { category: true, fund: true } } }
    });

    if (!txn) throw new HttpError(404, "Transaction not found");
    res.json(txn);
  })
);

transactionsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");

    const input = transactionUpdateSchema.parse(req.body);

    try {
      const txn = await prisma.transaction.update({
        where: { id },
        data: {
          ...(input.accountId !== undefined ? { accountId: input.accountId } : {}),
          ...(input.date !== undefined ? { date: new Date(input.date) } : {}),
          ...(input.amount !== undefined
            ? {
                amount:
                  typeof input.amount === "number"
                    ? input.amount.toFixed(2)
                    : input.amount
              }
            : {}),
          ...(input.direction !== undefined ? { direction: input.direction } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.externalReference !== undefined
            ? { externalReference: input.externalReference }
            : {}),
          ...(input.status !== undefined ? { status: input.status } : {})
        },
        include: { classifications: { include: { category: true, fund: true } } }
      });
      res.json(txn);
    } catch {
      throw new HttpError(404, "Transaction not found");
    }
  })
);

transactionsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");

    try {
      await prisma.transaction.delete({ where: { id } });
    } catch {
      throw new HttpError(404, "Transaction not found");
    }

    res.status(204).send();
  })
);

