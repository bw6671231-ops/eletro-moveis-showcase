import { describe, expect, it } from 'vitest';
import { nativeAdminOrder, nativePublicProduct, orderSubmissionSchema, type ProductRow } from '../lib/native-store';
import { orderCustomer } from '../lib/admin-orders';

const customer = { name: 'Maria Silva', cpf: '52998224725', phone: '84999999999', street: 'Rua das Flores', number: '12', complement: 'Casa', district: 'Centro', city: 'Várzea', state: 'RN', zip: '59185000', consent: true };
const product: ProductRow = {
  id: '11111111-1111-4111-8111-111111111111', handle: 'mesa', title: 'Mesa', status: 'ACTIVE', created_at: '', updated_at: '',
  data: { category: 'Sala', brand: '', description: '', characteristics: 'Madeira', images: [] },
  store_variants: [
    { id: '22222222-2222-4222-8222-222222222222', product_id: '11111111-1111-4111-8111-111111111111', data: { color: 'Branco', size: '', model: '', compareAtPrice: 0, sku: '', image: '' }, price: 899, stock: 5, enabled: true },
    { id: '33333333-3333-4333-8333-333333333333', product_id: '11111111-1111-4111-8111-111111111111', data: { color: 'Preto', size: '', model: '', compareAtPrice: 0, sku: '', image: '' }, price: 999, stock: 0, enabled: true },
  ],
};
describe('comércio próprio', () => {
  it('preserva preços e disponibilidade por cor do estoque próprio', () => {
    const variants = nativePublicProduct(product).node.variants.edges.map(v => v.node);
    expect(variants.map(v => [v.title, v.price.amount, v.quantityAvailable, v.availableForSale])).toEqual([['Branco', '899.00', 5, true], ['Preto', '999.00', 0, false]]);
  });
  it('recebe CPF, WhatsApp e endereço completos sem confirmar pagamento', () => {
    const order = nativeAdminOrder({ id: product.id, number: 1, session_key: 'test', request_id: product.id, customer, items: [{ id: product.id, title: 'Mesa', variantTitle: 'Branco', sku: '', price: 899, quantity: 2 }], total: 1798, payment_status: 'PENDING', fulfillment_status: 'UNFULFILLED', cancelled_at: null, created_at: '2026-12-08T23:00:00Z' });
    expect(orderCustomer(order)).toMatchObject({ name: 'Maria Silva', cpf: '52998224725', phone: '84999999999', street: 'Rua das Flores', number: '12', complement: 'Casa', district: 'Centro', city: 'Várzea', state: 'RN', zip: '59185000' });
    expect(order.displayFinancialStatus).toBe('PENDING');
    expect(order.totalPriceSet.shopMoney.amount).toBe('1798.00');
  });
  it('recusa pedidos sem CPF ou WhatsApp obrigatório', () => {
    const input = { requestId: product.id, customer, lines: [{ variantId: product.id, quantity: 1 }] };
    expect(orderSubmissionSchema.safeParse(input).success).toBe(true);
    expect(orderSubmissionSchema.safeParse({ ...input, customer: { ...customer, cpf: '' } }).success).toBe(false);
    expect(orderSubmissionSchema.safeParse({ ...input, customer: { ...customer, phone: '' } }).success).toBe(false);
  });
});
