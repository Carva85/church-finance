import { Router } from "express";
import { z } from "zod";

import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";

export const peopleRouter = Router();

const personCreateSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().nullable().optional(),
  addressLine1: z.string().nullable().optional(),
  addressLine2: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  postalCode: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  taxId: z.string().nullable().optional(),
  isMember: z.boolean().optional()
});

const personUpdateSchema = personCreateSchema.partial();

peopleRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const people = await prisma.person.findMany({ orderBy: [{ lastName: "asc" }, { firstName: "asc" }] });
    res.json(people);
  })
);

peopleRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = personCreateSchema.parse(req.body);
    try {
      const person = await prisma.person.create({ data: input });
      res.status(201).json(person);
    } catch (e) {
      throw new HttpError(409, "Person already exists", e);
    }
  })
);

peopleRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    const input = personUpdateSchema.parse(req.body);
    try {
      const person = await prisma.person.update({ where: { id }, data: input });
      res.json(person);
    } catch (e) {
      throw new HttpError(404, "Person not found", e);
    }
  })
);

peopleRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    try {
      await prisma.person.delete({ where: { id } });
    } catch {
      throw new HttpError(404, "Person not found");
    }
    res.status(204).send();
  })
);

