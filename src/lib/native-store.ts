import { z } from 'zod';
import type { Tables } from '@/integrations/supabase/types';
import { productEditorSchema, type AdminProduct } from './admin-products';
import type { StoreProduct } from './store-catalog';
import type { AdminOrder } from './admin-orders';
import { customerSchema } from './store-schemas';

export type ProductRow = Tables<'store_products'> & { store_variants: Tables<'store_variants'>[] };
export function nativeEditor(row: ProductRow) {
  const base = z.record(z.unknown()).parse(row.data);
  return productEditorSchema.parse({ ...base, id: row.id, title: row.title, status: row.status === 'ACTIVE' ? 'ACTIVE' : 'DRAFT', variants: row.store_variants.filter(v => v.enabled).map(v => ({ ...z.record(z.unknown()).parse(v.data), id: v.id, price: Number(v.price), stock: v.stock })) });
}
export function nativeAdminProduct(row: ProductRow): AdminProduct {
  const p = nativeEditor(row);
  return { id: row.id, title: row.title, status: row.status === 'ARCHIVED' ? 'ARCHIVED' : p.status, productType: p.category, vendor: p.brand, description: p.description, descriptionHtml: '', rawDescription: { value: p.description }, features: { value: p.characteristics }, images: { nodes: p.images.map(url => ({ url })) }, variants: { nodes: p.variants.map(v => ({ id: v.id ?? '', price: v.price.toFixed(2), stock: v.stock, compareAtPrice: v.compareAtPrice ? v.compareAtPrice.toFixed(2) : null, sku: v.sku, image: v.image ? { url: v.image } : null, selectedOptions: [{ name: 'Cor', value: v.color }, ...(v.size ? [{ name: 'Tamanho', value: v.size }] : []), ...(v.model ? [{ name: 'Modelo', value: v.model }] : [])] })) } };
}
export function nativePublicProduct(row: ProductRow): StoreProduct {
  const p = nativeEditor(row);
  const names = ['Cor', ...(p.variants.some(v => v.size) ? ['Tamanho'] : []), ...(p.variants.some(v => v.model) ? ['Modelo'] : [])];
  const optionValue = (v: (typeof p.variants)[number], name: string) => name === 'Cor' ? v.color : name === 'Tamanho' ? v.size || 'Único' : v.model || 'Único';
  const money = (amount: number) => ({ amount: amount.toFixed(2), currencyCode: 'BRL' });
  const urls = [...new Set([...p.images, ...p.variants.map(v => v.image).filter(Boolean)])];
  return { node: { id: row.id, handle: row.handle, title: p.title, description: [p.description, p.characteristics].filter(Boolean).join('\n\n'), productType: p.category, vendor: p.brand, priceRange: { minVariantPrice: money(Math.min(...p.variants.map(v => v.price))) }, images: { edges: urls.map(url => ({ node: { url, altText: p.variants.find(v => v.image === url)?.color ?? p.title } })) }, options: names.map(name => ({ name, values: [...new Set(p.variants.map(v => optionValue(v, name)))] })), variants: { edges: p.variants.map(v => ({ node: { id: v.id ?? '', title: names.map(name => optionValue(v, name)).join(' / '), image: v.image ? { url: v.image, altText: v.color } : null, price: money(v.price), compareAtPrice: v.compareAtPrice ? money(v.compareAtPrice) : null, availableForSale: v.stock > 0, quantityAvailable: v.stock, selectedOptions: names.map(name => ({ name, value: optionValue(v, name) })) } })) } } };
}
export function nativeAdminOrder(row: Tables<'store_orders'>): AdminOrder {
  const c = customerSchema.parse(row.customer);
  const items = z.array(z.object({ id: z.string(), title: z.string(), variantTitle: z.string(), sku: z.string(), price: z.coerce.number(), quantity: z.number() })).parse(row.items);
  const money = (n: number) => ({ shopMoney: { amount: n.toFixed(2), currencyCode: 'BRL' } });
  const keys = { name: 'Cliente', cpf: 'CPF', phone: 'WhatsApp', street: 'Rua', number: 'Número', complement: 'Complemento', district: 'Bairro', city: 'Cidade', state: 'UF', zip: 'CEP' } as const;
  return { id: row.id, name: `#${row.number}`, createdAt: row.created_at, email: null, phone: c.phone, displayFinancialStatus: row.payment_status, displayFulfillmentStatus: row.fulfillment_status, cancelledAt: row.cancelled_at, note: 'Pagamento a confirmar pela loja. Entrega e eventual frete a combinar.', customAttributes: Object.entries(keys).map(([key,value]) => ({ key: value, value: String(c[key as keyof typeof keys]) })), shippingAddress: { name: c.name, phone: c.phone, address1: c.street, address2: c.complement, city: c.city, province: c.state, zip: c.zip, country: 'Brasil' }, billingAddress: null, totalPriceSet: money(Number(row.total)), subtotalPriceSet: money(Number(row.total)), totalShippingPriceSet: money(0), totalDiscountsSet: money(0), lineItems: { nodes: items.map(v => ({ id: v.id, title: v.title, variantTitle: v.variantTitle, sku: v.sku, quantity: v.quantity, discountedTotalSet: money(v.price * v.quantity) })), pageInfo: { hasNextPage: false, endCursor: null } } };
}
export const orderSubmissionSchema = z.object({ requestId: z.string().uuid(), customer: customerSchema, lines: z.array(z.object({ variantId: z.string().uuid(), quantity: z.number().int().min(1).max(100) })).min(1).max(100) });
