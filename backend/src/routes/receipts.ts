import { Router } from "express";
import multer from "multer";
import crypto from "node:crypto";
import path from "node:path";
import { z } from "zod";

import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";
import {
  ClassificationSource,
  Direction,
  ReceiptStatus,
  TransactionStatus
} from "../generated/prisma/client/client";

export const receiptsRouter = Router();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, "uploads/receipts"),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").slice(0, 12);
    cb(null, `${crypto.randomUUID()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }
});

const receiptCreateSchema = z.object({
  submittedByUserId: z.coerce.number().int().positive(),
  dateIncurred: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date"),
  amount: z.union([z.number(), z.string()]),
  description: z.string().min(1),
  reimbursable: z.coerce.boolean().optional()
});

receiptsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const status = req.query.status ? String(req.query.status) : undefined;

    const receipts = await prisma.receipt.findMany({
      where: status ? { status: status as ReceiptStatus } : undefined,
      include: {
        submittedByUser: { select: { id: true, name: true, email: true, role: true } },
        linkedTransaction: true
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }]
    });
    res.json(receipts);
  })
);

receiptsRouter.post(
  "/",
  upload.single("file"),
  asyncHandler(async (req, res) => {
    const input = receiptCreateSchema.parse(req.body);

    const fileUrl = req.file ? `/uploads/receipts/${req.file.filename}` : null;

    const receipt = await prisma.receipt.create({
      data: {
        submittedByUserId: input.submittedByUserId,
        dateIncurred: new Date(input.dateIncurred),
        amount:
          typeof input.amount === "number"
            ? input.amount.toFixed(2)
            : String(input.amount).trim(),
        description: input.description,
        reimbursable: input.reimbursable ?? false,
        status: ReceiptStatus.pending,
        fileUrl: fileUrl ?? undefined
      },
      include: { submittedByUser: { select: { id: true, name: true, email: true, role: true } } }
    });

    res.status(201).json(receipt);
  })
);

const approveSchema = z.object({
  mode: z.enum(["link", "create"]).default("create"),
  linkedTransactionId: z.number().int().positive().optional(),
  accountId: z.number().int().positive().optional(),
  categoryId: z.number().int().positive(),
  fundId: z.number().int().positive().nullable().optional(),
  notes: z.string().nullable().optional()
});

receiptsRouter.post(
  "/:id/approve",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    const input = approveSchema.parse(req.body);

    const receipt = await prisma.receipt.findUnique({ where: { id } });
    if (!receipt) throw new HttpError(404, "Receipt not found");

    let txnId: number | null = null;

    if (input.mode === "link") {
      if (!input.linkedTransactionId) throw new HttpError(400, "linkedTransactionId is required");
      txnId = input.linkedTransactionId;
    } else {
      if (!input.accountId) throw new HttpError(400, "accountId is required");

      const txn = await prisma.transaction.create({
        data: {
          accountId: input.accountId,
          date: receipt.dateIncurred,
          amount: receipt.amount,
          direction: Direction.expense,
          description: receipt.description,
          externalReference: `receipt:${receipt.id}`,
          status: TransactionStatus.confirmed,
          classifications: {
            create: {
              categoryId: input.categoryId,
              fundId: input.fundId ?? undefined,
              notes: input.notes ?? undefined,
              source: ClassificationSource.manual
            }
          }
        }
      });
      txnId = txn.id;
    }

    const updated = await prisma.receipt.update({
      where: { id },
      data: {
        linkedTransactionId: txnId,
        status: ReceiptStatus.approved
      },
      include: {
        submittedByUser: { select: { id: true, name: true, email: true, role: true } },
        linkedTransaction: true
      }
    });

    res.json(updated);
  })
);

receiptsRouter.post(
  "/:id/reject",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    const updated = await prisma.receipt.update({
      where: { id },
      data: { status: ReceiptStatus.rejected },
      include: { submittedByUser: { select: { id: true, name: true, email: true, role: true } } }
    });
    res.json(updated);
  })
);

receiptsRouter.post(
  "/:id/proof-only",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    const updated = await prisma.receipt.update({
      where: { id },
      data: { status: ReceiptStatus.proof_only },
      include: { submittedByUser: { select: { id: true, name: true, email: true, role: true } } }
    });
    res.json(updated);
  })
);

receiptsRouter.post(
  "/:id/paid",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    const updated = await prisma.receipt.update({
      where: { id },
      data: { status: ReceiptStatus.paid },
      include: { submittedByUser: { select: { id: true, name: true, email: true, role: true } } }
    });
    res.json(updated);
  })
);

