import { Router } from "express";
import { z } from "zod";

import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";
import { CategoryType } from "../generated/prisma/client/client";

export const categoriesRouter = Router();

const categoryCreateSchema = z.object({
  name: z.string().min(1),
  type: z.nativeEnum(CategoryType),
  parentCategoryId: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().optional()
});

const categoryUpdateSchema = categoryCreateSchema.partial();

categoriesRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: [{ type: "asc" }, { name: "asc" }]
    });
    res.json(categories);
  })
);

categoriesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = categoryCreateSchema.parse(req.body);
    const category = await prisma.category.create({ data: input });
    res.status(201).json(category);
  })
);

categoriesRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) throw new HttpError(404, "Category not found");
    res.json(category);
  })
);

categoriesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    const input = categoryUpdateSchema.parse(req.body);

    try {
      const category = await prisma.category.update({ where: { id }, data: input });
      res.json(category);
    } catch {
      throw new HttpError(404, "Category not found");
    }
  })
);

categoriesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) throw new HttpError(400, "Invalid id");
    try {
      await prisma.category.delete({ where: { id } });
    } catch {
      throw new HttpError(404, "Category not found");
    }
    res.status(204).send();
  })
);

