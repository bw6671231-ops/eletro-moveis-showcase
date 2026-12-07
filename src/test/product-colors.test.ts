import { describe, expect, it } from "vitest";

import type { StoreProduct } from "@/lib/store-catalog";
import { colorChoices, colorGallery, colorOptionName, selectVariant } from "@/lib/product-variants";

const product = {
  node: {
    id: "1", title: "Sofá Retrátil", description: "", handle: "sofa-retratil", productType: "Sala", vendor: "Eletro",
    priceRange: { minVariantPrice: { amount: "1200.00", currencyCode: "BRL" } },
    images: {
      edges: [
        { node: { url: "https://cdn.test/veludo.jpg", altText: "Veludo" } },
        { node: { url: "https://cdn.test/linho.jpg", altText: "Linho" } },
        { node: { url: "https://cdn.test/detalhe.jpg", altText: "Detalhe" } },
      ],
    },
    variants: {
      edges: [
        { node: { id: "v1", title: "Veludo", image: { url: "https://cdn.test/veludo.jpg", altText: "Veludo" }, price: { amount: "1899.00", currencyCode: "BRL" }, compareAtPrice: null, availableForSale: true, quantityAvailable: 4, selectedOptions: [{ name: "Cor", value: "Veludo" }] } },
        { node: { id: "v2", title: "Linho", image: null, price: { amount: "1200.00", currencyCode: "BRL" }, compareAtPrice: { amount: "1500.00", currencyCode: "BRL" }, availableForSale: false, quantityAvailable: 0, selectedOptions: [{ name: "Cor", value: "Linho" }] } },
      ],
    },
    options: [{ name: "Cor", values: ["Veludo", "Linho"] }],
  },
} as unknown as StoreProduct;

describe("Cores do produto", () => {
  it("reconhece a opção de cor", () => {
    expect(colorOptionName(product.node)).toBe("Cor");
  });

  it("mostra preço e disponibilidade de cada cor", () => {
    const choices = colorChoices(product.node);
    expect(choices.map((c) => c.value)).toEqual(["Veludo", "Linho"]);
    expect(choices[0]?.price.amount).toBe("1899.00");
    expect(choices[0]?.available).toBe(true);
    expect(choices[1]?.price.amount).toBe("1200.00");
    expect(choices[1]?.available).toBe(false);
  });

  it("usa a foto da cor quando a variação não tem foto", () => {
    const choices = colorChoices(product.node);
    expect(choices[0]?.image?.url).toBe("https://cdn.test/veludo.jpg");
    expect(choices[1]?.image?.url).toBe("https://cdn.test/linho.jpg");
  });

  it("traz só as fotos da cor escolhida", () => {
    expect(colorGallery(product.node, "Linho").map((i) => i.url)).toEqual(["https://cdn.test/linho.jpg"]);
    expect(colorGallery(product.node, null)).toHaveLength(3);
  });

  it("seleciona a variação da cor e rejeita cor inexistente", () => {
    expect(selectVariant(product.node, "Linho", {})?.id).toBe("v2");
    expect(selectVariant(product.node, "Aço", {})).toBeNull();
  });
});
