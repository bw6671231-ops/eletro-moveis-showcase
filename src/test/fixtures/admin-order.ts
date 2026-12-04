import type { AdminOrder } from "../../lib/admin-orders";
const money = (amount: string) => ({ shopMoney: { amount, currencyCode: "BRL" } });
export const adminOrderFixture: AdminOrder = {
  id: "gid://shopify/Order/123", name: "#1001", createdAt: "2026-12-04T17:00:00Z",
  email: "maria@example.com", phone: null, displayFinancialStatus: "PENDING",
  displayFulfillmentStatus: "UNFULFILLED", cancelledAt: null, note: "Entregar à tarde",
  customAttributes: [
    { key: "Cliente", value: "Maria Silva" }, { key: "CPF", value: "52998224725" },
    { key: "WhatsApp", value: "84999999999" }, { key: "Rua", value: "Rua das Flores" },
    { key: "Número", value: "12" }, { key: "Complemento", value: "Casa" },
    { key: "Bairro", value: "Centro" }, { key: "Cidade", value: "Várzea" },
    { key: "UF", value: "RN" }, { key: "CEP", value: "59185000" },
  ], shippingAddress: null, billingAddress: null,
  totalPriceSet: money("919"), subtotalPriceSet: money("899"),
  totalShippingPriceSet: money("20"), totalDiscountsSet: money("0"),
  lineItems: { nodes: [{ id: "line-1", title: "Mesa", variantTitle: "Branco", sku: "M-BR", quantity: 1, discountedTotalSet: money("899") }], pageInfo: { hasNextPage: false, endCursor: null } },
};