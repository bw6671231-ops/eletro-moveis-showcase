import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { storefrontApiRequest, type ShopifyProduct } from "@/lib/shopify";
import type { CustomerDetails } from "@/lib/store-schemas";

export interface CartItem {
  lineId: string | null; product: ShopifyProduct; variantId: string; variantTitle: string;
  price: { amount: string; currencyCode: string }; quantity: number; selectedOptions: Array<{ name: string; value: string }>;
}
interface CartStore {
  items: CartItem[]; cartId: string | null; checkoutUrl: string | null; isLoading: boolean; isSyncing: boolean;
  customer: CustomerDetails | null;
  addItem: (item: Omit<CartItem, "lineId">) => Promise<void>; updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>; clearCart: () => void; syncCart: () => Promise<void>; getCheckoutUrl: () => string | null;
  setCustomer: (customer: CustomerDetails) => Promise<void>;
}
type UserError = { field: string[] | null; message: string };
const LINES = `lines(first: 100) { edges { node { id merchandise { ... on ProductVariant { id } } } } }`;
const CART_QUERY = `query cart($id: ID!) { cart(id: $id) { id totalQuantity } }`;
const CART_CREATE = `mutation cartCreate($input: CartInput!) { cartCreate(input: $input) { cart { id checkoutUrl ${LINES} } userErrors { field message } } }`;
const CART_ADD = `mutation cartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) { cartLinesAdd(cartId: $cartId, lines: $lines) { cart { id ${LINES} } userErrors { field message } } }`;
const CART_UPDATE = `mutation cartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) { cartLinesUpdate(cartId: $cartId, lines: $lines) { cart { id } userErrors { field message } } }`;
const CART_REMOVE = `mutation cartLinesRemove($cartId: ID!, $lineIds: [ID!]!) { cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { cart { id } userErrors { field message } } }`;

function formatCheckoutUrl(url: string) { try { const u = new URL(url); u.searchParams.set("channel", "online_store"); return u.toString(); } catch { return url; } }
const notFound = (errors: UserError[]) => errors.some((e) => /cart not found|does not exist/i.test(e.message));

const ATTRIBUTE_KEYS: Array<[keyof CustomerDetails, string]> = [
  ["name", "Cliente"], ["cpf", "CPF"], ["phone", "WhatsApp"], ["street", "Rua"], ["number", "Número"],
  ["complement", "Complemento"], ["district", "Bairro"], ["city", "Cidade"], ["state", "UF"], ["zip", "CEP"],
];

function cartAttributes(customer: CustomerDetails | null) {
  if (!customer) return [];
  return ATTRIBUTE_KEYS
    .map(([key, label]) => ({ key: label, value: String(customer[key] ?? "") }))
    .filter((attribute) => attribute.value.length > 0);
}

async function createCartWith(items: CartItem[], attributes: Array<{ key: string; value: string }>) {
  const input = { lines: items.map((i) => ({ quantity: i.quantity, merchandiseId: i.variantId })), ...(attributes.length ? { attributes } : {}) };
  const data = await storefrontApiRequest(CART_CREATE, { input });
  if (data?.data?.cartCreate?.userErrors?.length) return null;
  const cart = data?.data?.cartCreate?.cart;
  if (!cart?.checkoutUrl) return null;
  const edges: Array<{ node: { id: string; merchandise: { id: string } } }> = cart.lines?.edges ?? [];
  const next = items.map((i) => ({ ...i, lineId: edges.find((e) => e.node.merchandise.id === i.variantId)?.node?.id ?? null }));
  return { cartId: cart.id as string, checkoutUrl: formatCheckoutUrl(cart.checkoutUrl), items: next };
}
async function addLine(cartId: string, item: CartItem) {
  const data = await storefrontApiRequest(CART_ADD, { cartId, lines: [{ quantity: item.quantity, merchandiseId: item.variantId }] });
  const errors: UserError[] = data?.data?.cartLinesAdd?.userErrors || [];
  if (notFound(errors)) return { success: false, cartNotFound: true }; if (errors.length || !data) return { success: false };
  const line = (data.data.cartLinesAdd.cart.lines.edges as Array<{ node: { id: string; merchandise: { id: string } } }>).find((l) => l.node.merchandise.id === item.variantId);
  return { success: true, lineId: line?.node.id };
}
async function updateLine(cartId: string, lineId: string, quantity: number) {
  const data = await storefrontApiRequest(CART_UPDATE, { cartId, lines: [{ id: lineId, quantity }] });
  const errors: UserError[] = data?.data?.cartLinesUpdate?.userErrors || [];
  if (notFound(errors)) return { success: false, cartNotFound: true }; return { success: !!data && errors.length === 0 };
}
async function removeLine(cartId: string, lineId: string) {
  const data = await storefrontApiRequest(CART_REMOVE, { cartId, lineIds: [lineId] });
  const errors: UserError[] = data?.data?.cartLinesRemove?.userErrors || [];
  if (notFound(errors)) return { success: false, cartNotFound: true }; return { success: !!data && errors.length === 0 };
}

export const useCartStore = create<CartStore>()(persist((set, get) => ({
  items: [], cartId: null, checkoutUrl: null, isLoading: false, isSyncing: false, customer: null,
  addItem: async (item) => {
    const { items, cartId, clearCart } = get(); const existing = items.find((i) => i.variantId === item.variantId);
    set({ isLoading: true });
    try {
      if (!cartId) {
        const result = await createCartWith([{ ...item, lineId: null }], cartAttributes(get().customer));
        if (result) set({ cartId: result.cartId, checkoutUrl: result.checkoutUrl, items: result.items });
      } else if (existing?.lineId) {
        const quantity = existing.quantity + item.quantity; const result = await updateLine(cartId, existing.lineId, quantity);
        if (result.success) set({ items: get().items.map((i) => i.variantId === item.variantId ? { ...i, quantity } : i) }); else if (result.cartNotFound) clearCart();
      } else {
        const result = await addLine(cartId, { ...item, lineId: null });
        if (result.success) set({ items: [...get().items, { ...item, lineId: result.lineId ?? null }] }); else if (result.cartNotFound) clearCart();
      }
    } catch (error) { console.error("Failed to add item:", error); } finally { set({ isLoading: false }); }
  },
  updateQuantity: async (variantId, quantity) => {
    if (quantity <= 0) return get().removeItem(variantId);
    const { items, cartId, clearCart } = get(); const item = items.find((i) => i.variantId === variantId); if (!item?.lineId || !cartId) return;
    set({ isLoading: true });
    try { const result = await updateLine(cartId, item.lineId, quantity); if (result.success) set({ items: get().items.map((i) => i.variantId === variantId ? { ...i, quantity } : i) }); else if (result.cartNotFound) clearCart(); }
    catch (error) { console.error("Failed to update quantity:", error); } finally { set({ isLoading: false }); }
  },
  removeItem: async (variantId) => {
    const { items, cartId, clearCart } = get(); const item = items.find((i) => i.variantId === variantId); if (!item?.lineId || !cartId) return;
    set({ isLoading: true });
    try { const result = await removeLine(cartId, item.lineId); if (result.success) { const next = get().items.filter((i) => i.variantId !== variantId); if (next.length) set({ items: next }); else clearCart(); } else if (result.cartNotFound) clearCart(); }
    catch (error) { console.error("Failed to remove item:", error); } finally { set({ isLoading: false }); }
  },
  clearCart: () => set({ items: [], cartId: null, checkoutUrl: null }),
  setCustomer: async (customer) => {
    set({ customer });
    const { cartId, items } = get();
    if (!cartId || !items.length) return;
    set({ isSyncing: true });
    try {
      const rebuilt = await createCartWith(items, cartAttributes(customer));
      if (rebuilt) set({ cartId: rebuilt.cartId, checkoutUrl: rebuilt.checkoutUrl, items: rebuilt.items });
    } catch (error) { console.error("Failed to attach customer details:", error); } finally { set({ isSyncing: false }); }
  },
  getCheckoutUrl: () => get().checkoutUrl,
  syncCart: async () => {
    const { cartId, isSyncing, clearCart } = get(); if (!cartId || isSyncing) return;
    set({ isSyncing: true });
    try { const data = await storefrontApiRequest(CART_QUERY, { id: cartId }); if (!data) return; const cart = data?.data?.cart; if (!cart || cart.totalQuantity === 0) clearCart(); }
    catch (error) { console.error("Failed to sync cart with Shopify:", error); } finally { set({ isSyncing: false }); }
  },
}), { name: "shopify-cart", storage: createJSONStorage(() => localStorage), partialize: (s) => ({ items: s.items, cartId: s.cartId, checkoutUrl: s.checkoutUrl, customer: s.customer }) }));