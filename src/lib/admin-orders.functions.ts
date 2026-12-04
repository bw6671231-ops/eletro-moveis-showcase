import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import type { AdminOrder } from "./admin-orders";

const money = "{ shopMoney { amount currencyCode } }";
const address = "{ name phone address1 address2 city province zip country }";
const fields = `id name createdAt email phone displayFinancialStatus displayFulfillmentStatus cancelledAt note customAttributes { key value } shippingAddress ${address} billingAddress ${address} totalPriceSet ${money} subtotalPriceSet ${money} totalShippingPriceSet ${money} totalDiscountsSet ${money} lineItems(first: 250) { nodes { id title variantTitle sku quantity discountedTotalSet ${money} } pageInfo { hasNextPage endCursor } }`;
export const listAdminOrders = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ search: z.string().max(200), status: z.enum(["all", "pending", "paid", "unfulfilled", "cancelled"]), cursor: z.string().max(1000).nullable() }).parse(input))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { requireProductAdmin } = await import("./admin-session.server");
    const sessionSecret = process.env["SESSION_SECRET"];
    if (!sessionSecret) throw new Error("Acesso administrativo indisponível.");
    await requireProductAdmin(sessionSecret);
    const id = process.env["SHOPIFY_ADMIN_CLIENT_ID"];
    const secret = process.env["SHOPIFY_ADMIN_CLIENT_SECRET"];
    if (!id || !secret) return { configured: false, orders: [] as AdminOrder[], hasNextPage: false, endCursor: null as string | null };
    const filters = { all: "", pending: "financial_status:pending", paid: "financial_status:paid", unfulfilled: "fulfillment_status:unfulfilled", cancelled: "status:cancelled" };
    const search = data.search.replace(/["\\:*()]/g, "").trim();
    const query = [filters[data.status], ...(search ? [`(name:*${search}* OR email:*${search}*)`] : [])].filter(Boolean).join(" AND ");
    const { shopifyAdminRequest } = await import("./shopify-admin.server");
    try {
      const result = await shopifyAdminRequest<{ orders: { nodes: AdminOrder[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } } }>(id, secret,
        `query($query: String!, $after: String) { orders(first: 20, after: $after, query: $query, sortKey: CREATED_AT, reverse: true) { nodes { ${fields} } pageInfo { hasNextPage endCursor } } }`, { query, after: data.cursor });
      return { configured: true, orders: result.orders.nodes, ...result.orders.pageInfo };
    } catch {
      throw new Error("Não foi possível consultar os pedidos. Verifique a conexão Shopify, a permissão read_orders e o acesso aos dados protegidos dos clientes.");
    }
  });