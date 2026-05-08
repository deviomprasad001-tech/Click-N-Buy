import { Router, type IRouter } from "express";
import { eq, ilike, and, gte, lte, asc, desc, sql } from "drizzle-orm";
import { db, productsTable } from "@workspace/db";
import {
  ListProductsQueryParams,
  GetProductParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/products", async (req, res): Promise<void> => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { page, size, sort, direction, category, search, minPrice, maxPrice } = parsed.data;
  const offset = (page ?? 0) * (size ?? 12);
  const limit = size ?? 12;

  const conditions = [];
  if (category) conditions.push(eq(productsTable.category, category));
  if (search) conditions.push(ilike(productsTable.name, `%${search}%`));
  if (minPrice != null) conditions.push(gte(productsTable.price, minPrice));
  if (maxPrice != null) conditions.push(lte(productsTable.price, maxPrice));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  let sortCol;
  switch (sort) {
    case "price": sortCol = productsTable.price; break;
    case "category": sortCol = productsTable.category; break;
    case "createdAt": sortCol = productsTable.createdAt; break;
    default: sortCol = productsTable.name;
  }

  const orderFn = (direction ?? "asc") === "desc" ? desc : asc;

  const [products, countResult] = await Promise.all([
    db
      .select()
      .from(productsTable)
      .where(whereClause)
      .orderBy(orderFn(sortCol))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(productsTable)
      .where(whereClause),
  ]);

  const totalItems = countResult[0]?.count ?? 0;
  const totalPages = Math.ceil(totalItems / limit);

  res.json({
    products: products.map(p => ({
      ...p,
      createdAt: p.createdAt.toISOString(),
    })),
    totalPages,
    totalItems,
    currentPage: page ?? 0,
  });
});

router.get("/products/categories", async (_req, res): Promise<void> => {
  const result = await db
    .selectDistinct({ category: productsTable.category })
    .from(productsTable)
    .orderBy(asc(productsTable.category));

  res.json(result.map(r => r.category));
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, params.data.id));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json({ ...product, createdAt: product.createdAt.toISOString() });
});

export default router;
