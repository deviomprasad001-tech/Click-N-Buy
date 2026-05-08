import { Router, type IRouter } from "express";
import { eq, sql, desc } from "drizzle-orm";
import { db, productsTable, ordersTable, orderItemsTable, usersTable } from "@workspace/db";
import {
  CreateProductBody,
  UpdateProductBody,
  UpdateProductParams,
  DeleteProductParams,
  ListAllOrdersQueryParams,
  UpdateOrderStatusParams,
  UpdateOrderStatusBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

const requireAdmin = (req: any, res: any): boolean => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  if (req.user.role !== "ADMIN") {
    res.status(403).json({ error: "Forbidden: Admin access required" });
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

router.post("/admin/products", async (req: any, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db.insert(productsTable).values(parsed.data).returning();
  res.status(201).json(formatProduct(product));
});

router.put("/admin/products/:id", async (req: any, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [product] = await db
    .update(productsTable)
    .set(parsed.data)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(formatProduct(product));
});

router.delete("/admin/products/:id", async (req: any, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [product] = await db
    .delete(productsTable)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/admin/orders", async (req: any, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const parsed = ListAllOrdersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { status, page, size } = parsed.data;
  const offset = (page ?? 0) * (size ?? 20);
  const limit = size ?? 20;

  const whereClause = status ? eq(ordersTable.status, status) : undefined;

  const [orders, countResult] = await Promise.all([
    db
      .select()
      .from(ordersTable)
      .where(whereClause)
      .orderBy(desc(ordersTable.orderDate))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(ordersTable)
      .where(whereClause),
  ]);

  const totalItems = countResult[0]?.count ?? 0;
  const totalPages = Math.ceil(totalItems / limit);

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

  res.json({ orders: result, totalPages, totalItems, currentPage: page ?? 0 });
});

router.patch("/admin/orders/:id/status", async (req: any, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const params = UpdateOrderStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db
    .update(ordersTable)
    .set({ status: parsed.data.status })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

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

router.get("/admin/stats", async (req: any, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const [revenueResult, orderCount, productCount, userCount, statusCounts, recentOrders] = await Promise.all([
    db.select({ total: sql<number>`coalesce(sum(total_amount), 0)::float` }).from(ordersTable),
    db.select({ count: sql<number>`count(*)::int` }).from(ordersTable),
    db.select({ count: sql<number>`count(*)::int` }).from(productsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(usersTable),
    db
      .select({ status: ordersTable.status, count: sql<number>`count(*)::int` })
      .from(ordersTable)
      .groupBy(ordersTable.status),
    db
      .select()
      .from(ordersTable)
      .orderBy(desc(ordersTable.orderDate))
      .limit(5),
  ]);

  const recentOrdersWithItems = await Promise.all(
    recentOrders.map(async (order) => {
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

  res.json({
    totalRevenue: revenueResult[0]?.total ?? 0,
    totalOrders: orderCount[0]?.count ?? 0,
    totalProducts: productCount[0]?.count ?? 0,
    totalUsers: userCount[0]?.count ?? 0,
    ordersByStatus: statusCounts.map(s => ({ status: s.status, count: s.count })),
    recentOrders: recentOrdersWithItems,
  });
});

export default router;
