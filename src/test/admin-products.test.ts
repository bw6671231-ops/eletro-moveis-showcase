import { describe, expect, it } from "vitest";
import { emptyProduct, productEditorSchema, productTransition } from "../lib/admin-products";
describe("gestão de produtos", () => {
  it("excluir arquiva sem apagar o produto", () =>
    expect(productTransition("exclude")).toBe("ARCHIVED"));
  it("restaurar volta como rascunho, sem publicar automaticamente", () =>
    expect(productTransition("restore")).toBe("DRAFT"));
  it("mantém preço separado por cor", () => {
    const product = {
      ...emptyProduct(),
      title: "Guarda-roupa",
      category: "Quarto",
      variants: [
        { color: "Branco", size: "", model: "", price: 899, compareAtPrice: 0, sku: "", image: "", stock: 5 },
        { color: "Preto", size: "", model: "", price: 999, compareAtPrice: 0, sku: "", image: "", stock: 5 },
      ],
    };
    expect(productEditorSchema.parse(product).variants.map((v) => v.price)).toEqual([899, 999]);
  });
  it("rejeita combinações duplicadas para o mesmo produto", () => {
    const product = emptyProduct();
    product.title = "Guarda-roupa";
    product.category = "Quarto";
    product.variants = [
      { color: "Branco", size: "", model: "", price: 899, compareAtPrice: 0, sku: "", image: "", stock: 5 },
      { color: "Branco", size: "", model: "", price: 999, compareAtPrice: 0, sku: "", image: "", stock: 5 },
    ];
    expect(productEditorSchema.safeParse(product).success).toBe(false);
  });
});
