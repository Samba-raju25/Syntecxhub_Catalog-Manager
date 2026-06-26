import { Router, type IRouter } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, ilike, and, gte, lte, sql, desc, asc, type SQL } from "drizzle-orm";
import {
  ListProductsQueryParams,
  GetProductParams,
  CreateProductBody,
  UpdateProductBody,
  UpdateProductParams,
  DeleteProductParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

const VALID_SORT_FIELDS: Record<string, SQL> = {
  price: asc(productsTable.price),
  "-price": desc(productsTable.price),
  rating: asc(productsTable.rating),
  "-rating": desc(productsTable.rating),
  createdAt: asc(productsTable.createdAt),
  "-createdAt": desc(productsTable.createdAt),
  name: asc(productsTable.name),
  "-name": desc(productsTable.name),
};

function toProduct(row: typeof productsTable.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    brand: row.brand,
    price: parseFloat(row.price),
    stock: row.stock,
    rating: parseFloat(row.rating),
    sku: row.sku,
    imageUrl: row.imageUrl,
    available: row.available,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

router.get("/products/stats", async (req, res): Promise<void> => {
  const [stats] = await db
    .select({
      totalProducts: sql<number>`count(*)::int`,
      avgPrice: sql<number>`round(avg(${productsTable.price})::numeric, 2)`,
      highestPrice: sql<number>`max(${productsTable.price})`,
      lowestPrice: sql<number>`min(${productsTable.price})`,
      avgRating: sql<number>`round(avg(${productsTable.rating})::numeric, 2)`,
      totalStock: sql<number>`sum(${productsTable.stock})::int`,
    })
    .from(productsTable);

  res.json({
    totalProducts: stats.totalProducts ?? 0,
    avgPrice: stats.avgPrice ?? 0,
    highestPrice: stats.highestPrice ?? 0,
    lowestPrice: stats.lowestPrice ?? 0,
    avgRating: stats.avgRating ?? 0,
    totalStock: stats.totalStock ?? 0,
  });
});

router.get("/products/category-summary", async (req, res): Promise<void> => {
  const rows = await db
    .select({
      category: productsTable.category,
      productCount: sql<number>`count(*)::int`,
      avgPrice: sql<number>`round(avg(${productsTable.price})::numeric, 2)`,
      totalStock: sql<number>`sum(${productsTable.stock})::int`,
    })
    .from(productsTable)
    .groupBy(productsTable.category)
    .orderBy(asc(productsTable.category));

  res.json(rows.map((r) => ({
    category: r.category,
    productCount: r.productCount,
    avgPrice: r.avgPrice,
    totalStock: r.totalStock,
  })));
});

router.get("/products/top-rated", async (req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(productsTable)
    .orderBy(desc(productsTable.rating))
    .limit(5);

  res.json(rows.map(toProduct));
});

router.get("/products", async (req, res): Promise<void> => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { page = 1, limit = 12, search, category, brand, minPrice, maxPrice, available, rating, sort } = parsed.data;

  const conditions: SQL[] = [];

  if (search) {
    conditions.push(ilike(productsTable.name, `%${search}%`));
  }
  if (category) {
    conditions.push(ilike(productsTable.category, category));
  }
  if (brand) {
    conditions.push(ilike(productsTable.brand, brand));
  }
  if (minPrice !== undefined) {
    conditions.push(gte(productsTable.price, String(minPrice)));
  }
  if (maxPrice !== undefined) {
    conditions.push(lte(productsTable.price, String(maxPrice)));
  }
  if (available !== undefined) {
    conditions.push(eq(productsTable.available, available));
  }
  if (rating !== undefined) {
    conditions.push(gte(productsTable.rating, String(rating)));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const orderClause = sort && VALID_SORT_FIELDS[sort] ? VALID_SORT_FIELDS[sort] : desc(productsTable.createdAt);

  const [countResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(productsTable)
    .where(whereClause);

  const totalProducts = countResult?.count ?? 0;
  const totalPages = Math.ceil(totalProducts / limit);
  const offset = (page - 1) * limit;

  const rows = await db
    .select()
    .from(productsTable)
    .where(whereClause)
    .orderBy(orderClause)
    .limit(limit)
    .offset(offset);

  res.json({
    products: rows.map(toProduct),
    totalProducts,
    totalPages,
    currentPage: page,
  });
});

router.post("/products", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, description, category, brand, price, stock, rating, sku, imageUrl, available } = parsed.data;

  const existing = await db.select().from(productsTable).where(eq(productsTable.sku, sku)).limit(1);
  if (existing.length > 0) {
    res.status(409).json({ error: "SKU already exists" });
    return;
  }

  const [product] = await db
    .insert(productsTable)
    .values({
      name,
      description: description ?? "",
      category,
      brand,
      price: String(price),
      stock: stock ?? 0,
      rating: String(rating ?? 0),
      sku,
      imageUrl: imageUrl ?? "",
      available: available ?? true,
    })
    .returning();

  req.log.info({ productId: product.id }, "Product created");
  res.status(201).json(toProduct(product));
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
    .where(eq(productsTable.id, params.data.id))
    .limit(1);

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(toProduct(product));
});

router.put("/products/:id", requireAuth, async (req, res): Promise<void> => {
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

  const updates: Record<string, unknown> = {};
  const data = parsed.data;

  if (data.name !== undefined) updates.name = data.name;
  if (data.description !== undefined) updates.description = data.description;
  if (data.category !== undefined) updates.category = data.category;
  if (data.brand !== undefined) updates.brand = data.brand;
  if (data.price !== undefined) updates.price = String(data.price);
  if (data.stock !== undefined) updates.stock = data.stock;
  if (data.rating !== undefined) updates.rating = String(data.rating);
  if (data.sku !== undefined) updates.sku = data.sku;
  if (data.imageUrl !== undefined) updates.imageUrl = data.imageUrl;
  if (data.available !== undefined) updates.available = data.available;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [product] = await db
    .update(productsTable)
    .set(updates)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  req.log.info({ productId: product.id }, "Product updated");
  res.json(toProduct(product));
});

router.delete("/products/:id", requireAuth, async (req, res): Promise<void> => {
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

  req.log.info({ productId: params.data.id }, "Product deleted");
  res.sendStatus(204);
});

export default router;
