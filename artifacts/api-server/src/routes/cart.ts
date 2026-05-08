import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, cartItemsTable, productsTable } from "@workspace/db";
import {
  AddToCartBody,
  UpdateCartItemBody,
  UpdateCartItemParams,
  RemoveFromCartParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const requireAuth = (req: any, res: any): boolean => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  return true;
};

const formatProduct = (p: any) => ({
  ...p,
  createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt,
});

router.get("/cart", async (req: any, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const userId = req.user.id;
  const items = await db
    .select({
      id: cartItemsTable.id,
      quantity: cartItemsTable.quantity,
      product: {
        id: productsTable.id,
        name: productsTable.name,
        price: productsTable.price,
        stock: productsTable.stock,
        description: productsTable.description,
        imageLink: productsTable.imageLink,
        category: productsTable.category,
        createdAt: productsTable.createdAt,
      },
    })
    .from(cartItemsTable)
    .innerJoin(productsTable, eq(cartItemsTable.productId, productsTable.id))
    .where(eq(cartItemsTable.userId, userId));

  res.json(items.map(item => ({ ...item, product: formatProduct(item.product) })));
});

router.post("/cart", async (req: any, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const parsed = AddToCartBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = req.user.id;
  const { productId, quantity } = parsed.data;

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, productId));

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const [existing] = await db
    .select()
    .from(cartItemsTable)
    .where(and(eq(cartItemsTable.userId, userId), eq(cartItemsTable.productId, productId)));

  let cartItem;
  if (existing) {
    [cartItem] = await db
      .update(cartItemsTable)
      .set({ quantity: existing.quantity + quantity })
      .where(eq(cartItemsTable.id, existing.id))
      .returning();
  } else {
    [cartItem] = await db
      .insert(cartItemsTable)
      .values({ userId, productId, quantity })
      .returning();
  }

  res.json({ id: cartItem.id, quantity: cartItem.quantity, product: formatProduct(product) });
});

router.patch("/cart/:id", async (req: any, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const params = UpdateCartItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateCartItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = req.user.id;
  const [item] = await db
    .select()
    .from(cartItemsTable)
    .where(and(eq(cartItemsTable.id, params.data.id), eq(cartItemsTable.userId, userId)));

  if (!item) {
    res.status(404).json({ error: "Cart item not found" });
    return;
  }

  const [updated] = await db
    .update(cartItemsTable)
    .set({ quantity: parsed.data.quantity })
    .where(eq(cartItemsTable.id, params.data.id))
    .returning();

  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, updated.productId));
  res.json({ id: updated.id, quantity: updated.quantity, product: formatProduct(product) });
});

router.delete("/cart/:id", async (req: any, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const params = RemoveFromCartParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const userId = req.user.id;
  const [item] = await db
    .select()
    .from(cartItemsTable)
    .where(and(eq(cartItemsTable.id, params.data.id), eq(cartItemsTable.userId, userId)));

  if (!item) {
    res.status(404).json({ error: "Cart item not found" });
    return;
  }

  await db.delete(cartItemsTable).where(eq(cartItemsTable.id, params.data.id));
  res.sendStatus(204);
});

router.delete("/cart", async (req: any, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const userId = req.user.id;
  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, userId));
  res.sendStatus(204);
});

export default router;
