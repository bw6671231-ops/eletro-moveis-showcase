export type OrderAddress = {
  name: string | null; phone: string | null; address1: string | null;
  address2: string | null; city: string | null; province: string | null;
  zip: string | null; country: string | null;
};
export type OrderMoney = { shopMoney: { amount: string; currencyCode: string } };
export type AdminOrder = {
  id: string; name: string; createdAt: string; email: string | null; phone: string | null;
  displayFinancialStatus: string | null; displayFulfillmentStatus: string; cancelledAt: string | null;
  note: string | null; customAttributes: Array<{ key: string; value: string }>;
  shippingAddress: OrderAddress | null; billingAddress: OrderAddress | null;
  totalPriceSet: OrderMoney; subtotalPriceSet: OrderMoney;
  totalShippingPriceSet: OrderMoney; totalDiscountsSet: OrderMoney;
  lineItems: { nodes: Array<{ id: string; title: string; variantTitle: string | null; sku: string | null; quantity: number; discountedTotalSet: OrderMoney }>; pageInfo: { hasNextPage: boolean; endCursor: string | null } };
};
export function orderCustomer(order: AdminOrder) {
  const attributes = new Map(order.customAttributes.map((a) => [a.key, a.value]));
  const address = order.shippingAddress ?? order.billingAddress;
  const value = (key: string, fallback?: string | null) => attributes.get(key)?.trim() || fallback || "";
  return {
    name: value("Cliente", address?.name), cpf: value("CPF"),
    phone: value("WhatsApp", order.phone || address?.phone), email: order.email || "",
    street: value("Rua", address?.address1), number: value("Número"),
    complement: value("Complemento", address?.address2), district: value("Bairro"),
    city: value("Cidade", address?.city), state: value("UF", address?.province),
    zip: value("CEP", address?.zip), country: address?.country || "",
  };
}
const statuses: Record<string, string> = {
  PENDING: "Pagamento pendente", AUTHORIZED: "Pagamento autorizado", PAID: "Pago",
  PARTIALLY_PAID: "Pago parcialmente", REFUNDED: "Reembolsado", PARTIALLY_REFUNDED: "Reembolsado parcialmente",
  VOIDED: "Pagamento cancelado", EXPIRED: "Pagamento expirado", UNFULFILLED: "Não enviado",
  FULFILLED: "Enviado", PARTIALLY_FULFILLED: "Enviado parcialmente", IN_PROGRESS: "Em preparação",
  ON_HOLD: "Em espera", SCHEDULED: "Agendado", RESTOCKED: "Devolvido ao estoque",
};
export const orderStatus = (status: string | null) => status ? statuses[status] ?? status : "Não informado";
export const orderMoney = (money: OrderMoney) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: money.shopMoney.currencyCode }).format(Number(money.shopMoney.amount));
export function orderSheet(order: AdminOrder) {
  const c = orderCustomer(order);
  return [
    `Pedido ${order.name}`, `Data: ${new Date(order.createdAt).toLocaleString("pt-BR")}`,
    `Pagamento: ${orderStatus(order.displayFinancialStatus)}`, `Entrega: ${orderStatus(order.displayFulfillmentStatus)}`,
    ...(order.cancelledAt ? ["Pedido cancelado"] : []),
    ...Object.entries({ Cliente: c.name, CPF: c.cpf, WhatsApp: c.phone, "E-mail": c.email, Rua: c.street, "Número": c.number, Complemento: c.complement, Bairro: c.district, Cidade: c.city, UF: c.state, CEP: c.zip, "País": c.country }).map(([key, value]) => `${key}: ${value || "Não informado"}`),
    "", "Itens:", ...order.lineItems.nodes.map((i) => `${i.quantity}x ${i.title}${i.variantTitle ? ` — ${i.variantTitle}` : ""} | SKU: ${i.sku || "Não informado"} | ${orderMoney(i.discountedTotalSet)}`),
    ...(order.lineItems.pageInfo.hasNextPage ? ["Há mais itens neste pedido; consulte a loja para a lista completa."] : []),
    `Subtotal: ${orderMoney(order.subtotalPriceSet)}`, `Descontos: ${orderMoney(order.totalDiscountsSet)}`,
    `Frete a combinar: ${orderMoney(order.totalShippingPriceSet)}`, `Total: ${orderMoney(order.totalPriceSet)}`,
    `Observações: ${order.note || "Não informadas"}`,
  ].join("\n");
}