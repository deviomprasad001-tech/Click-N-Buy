import { Router, type IRouter } from "express";
import { sql, asc } from "drizzle-orm";
import { db, productsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/stats/summary", async (_req, res): Promise<void> => {
  const [productCount, categoryResult, topCategories] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(productsTable),
    db.selectDistinct({ category: productsTable.category }).from(productsTable),
    db
      .select({ category: productsTable.category, count: sql<number>`count(*)::int` })
      .from(productsTable)
      .groupBy(productsTable.category)
      .orderBy(asc(productsTable.category))
      .limit(6),
  ]);

  res.json({
    totalProducts: productCount[0]?.count ?? 0,
    totalCategories: categoryResult.length,
    featuredCategories: topCategories.map(r => r.category),
  });
});

export default router;
