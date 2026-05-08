import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, ordersTable, orderItemsTable, cartItemsTable, productsTable } from "@workspace/db";
import {
  CreateOrderBody,
  GetOrderParams,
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

const formatOrder = (order: any, items: any[]) => ({
  id: order.id,
  totalAmount: order.totalAmount,
  deliveryAddress: order.deliveryAddress,
  orderDate: order.orderDate instanceof Date ? order.orderDate.toISOString() : order.orderDate,
  status: order.status,
  orderItems: items,
});

router.get("/orders", async (req: any, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const userId = req.user.id;
  const orders = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.userId, userId))
    .orderBy(ordersTable.orderDate);

  const result = await Promise.all(
    orders.map(async (order) => {
      const items = await db
        .select({
          id: orderItemsTable.id,
          quantity: orderItemsTable.quantity,
          price: orderItemsTable.price,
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
        .from(orderItemsTable)
        .innerJoin(productsTable, eq(orderItemsTable.productId, productsTable.id))
        .where(eq(orderItemsTable.orderId, order.id));

      return formatOrder(order, items.map(i => ({ ...i, product: formatProduct(i.product) })));
    })
  );

  res.json(result);
});

router.post("/orders", async (req: any, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = req.user.id;

  const cartItems = await db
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

  if (cartItems.length === 0) {
    res.status(400).json({ error: "Cart is empty" });
    return;
  }

  const totalAmount = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const [order] = await db
    .insert(ordersTable)
    .values({
      userId,
      totalAmount,
      deliveryAddress: parsed.data.deliveryAddress,
      status: "PENDING",
    })
    .returning();

  await db.insert(orderItemsTable).values(
    cartItems.map(item => ({
      orderId: order.id,
      productId: item.product.id,
      quantity: item.quantity,
      price: item.product.price,
    }))
  );

  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, userId));

  const orderItems = cartItems.map(item => ({
    id: 0,
    quantity: item.quantity,
    price: item.product.price,
    product: formatProduct(item.product),
  }));

  res.status(201).json(formatOrder(order, orderItems));
});

router.get("/orders/:id", async (req: any, res): Promise<void> => {
  if (!requireAuth(req, res)) return;

  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const userId = req.user.id;
  const isAdmin = req.user.role === "ADMIN";

  const condition = isAdmin
    ? eq(ordersTable.id, params.data.id)
    : and(eq(ordersTable.id, params.data.id), eq(ordersTable.userId, userId));

  const [order] = await db.select().from(ordersTable).where(condition);

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const items = await db
    .select({
      id: orderItemsTable.id,
      quantity: orderItemsTable.quantity,
      price: orderItemsTable.price,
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
    .from(orderItemsTable)
    .innerJoin(productsTable, eq(orderItemsTable.productId, productsTable.id))
    .where(eq(orderItemsTable.orderId, order.id));

  res.json(formatOrder(order, items.map(i => ({ ...i, product: formatProduct(i.product) }))));
});

export default router;
