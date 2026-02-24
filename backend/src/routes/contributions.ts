import { Router } from "express";
import { z } from "zod";

import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";

export const contributionsRouter = Router();

const contributionCreateSchema = z.object({
  personId: z.number().int().positive(),
  transactionId: z.number().int().positive(),
  amount: z.union([z.number(), z.string()]),
  type: z.string().min(1),
  fundId: z.number().int().positive().nullable().optional()
});

contributionsRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const contributions = await prisma.contribution.findMany({
      include: {
        person: true,
        fund: true,
        transaction: true
      },
      orderBy: [{ id: "desc" }]
    });
    res.json(contributions);
  })
);

contributionsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = contributionCreateSchema.parse(req.body);
    try {
      const contribution = await prisma.contribution.create({
        data: {
          personId: input.personId,
          transactionId: input.transactionId,
          amount: typeof input.amount === "number" ? input.amount.toFixed(2) : String(input.amount).trim(),
          type: input.type,
          fundId: input.fundId ?? undefined
        },
        include: { person: true, fund: true, transaction: true }
      });
      res.status(201).json(contribution);
    } catch (e) {
      throw new HttpError(409, "Contribution link already exists", e);
    }
  })
);

contributionsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    try {
      await prisma.contribution.delete({ where: { id } });
    } catch {
      throw new HttpError(404, "Contribution not found");
    }
    res.status(204).send();
  })
);

