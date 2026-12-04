import { describe, expect, it } from "vitest";
import { orderCustomer, orderSheet } from "../lib/admin-orders";
import { adminOrderFixture } from "./fixtures/admin-order";
describe("ficha do cliente nos pedidos", () => {
  const customerData = adminOrderFixture;
  it("preserva nome, CPF e WhatsApp anexados ao carrinho", () => {
    const c = orderCustomer(customerData);
    expect([c.name, c.cpf, c.phone]).toEqual(["Maria Silva", "52998224725", "84999999999"]);
  });
  it("preserva todos os campos do endereço de entrega", () => {
    const c = orderCustomer(customerData);
    expect([c.street, c.number, c.complement, c.district, c.city, c.state, c.zip]).toEqual(["Rua das Flores", "12", "Casa", "Centro", "Várzea", "RN", "59185000"]);
  });
  it("usa o endereço Shopify quando não há atributos e não inventa CPF", () => {
    const c = orderCustomer({ ...customerData, customAttributes: [], shippingAddress: { name: "Ana Souza", phone: "84988888888", address1: "Rua A, 10", address2: null, city: "Várzea", province: "RN", zip: "59185000", country: "Brasil" } });
    expect(c.name).toBe("Ana Souza"); expect(c.street).toBe("Rua A, 10"); expect(c.cpf).toBe("");
  });
  it("inclui os dados reais da ficha na cópia e na impressão", () => {
    const sheet = orderSheet(customerData);
    for (const value of ["Maria Silva", "52998224725", "84999999999", "Rua das Flores", "59185000", "Mesa", "Branco", "M-BR", "Entregar à tarde"]) expect(sheet).toContain(value);
  });
});