import { z } from "zod";
import { imageUrl } from "./store-schemas";

export const productEditorSchema = z
  .object({
    id: z.string().uuid().optional(),
    title: z.string().trim().min(2, "Informe o nome do produto.").max(200),
    description: z.string().max(20000),
    category: z.string().trim().min(1, "Informe a categoria.").max(200),
    brand: z.string().trim().max(200),
    characteristics: z.string().max(10000),
    status: z.enum(["ACTIVE", "DRAFT"]),
    images: z.array(imageUrl.refine(Boolean, "Informe o endereço da foto.")),
    variants: z
      .array(
        z.object({
          id: z.string().uuid().optional(),
          color: z.string().trim().min(1, "Informe a cor.").max(100),
          size: z.string().trim().max(100),
          model: z.string().trim().max(100),
          price: z.number().finite().positive("O preço precisa ser maior que zero."),
          compareAtPrice: z.number().finite().nonnegative(),
          sku: z.string().trim().max(100),
          image: imageUrl,
          stock: z.number().int().min(0).max(1000000).default(0),
        }),
      )
      .min(1, "Adicione ao menos uma variação.")
      .max(100),
  })
  .superRefine((p, ctx) => {
    const combinations = new Set<string>();
    p.variants.forEach((v, i) => {
      const key = JSON.stringify([
        v.color.toLowerCase(),
        v.size.toLowerCase(),
        v.model.toLowerCase(),
      ]);
      if (combinations.has(key))
        ctx.addIssue({
          code: "custom",
          path: ["variants", i],
          message: "Esta combinação de cor, tamanho e modelo já existe.",
        });
      combinations.add(key);
      if (v.compareAtPrice && v.compareAtPrice <= v.price)
        ctx.addIssue({
          code: "custom",
          path: ["variants", i],
          message: "O preço original precisa ser maior que o preço de venda.",
        });
    });
  });
export type ProductEditorData = z.infer<typeof productEditorSchema>;
export type AdminProduct = {
  id: string;
  title: string;
  status: "ACTIVE" | "DRAFT" | "ARCHIVED";
  productType: string;
  vendor: string;
  description: string;
  descriptionHtml: string;
  rawDescription: { value: string } | null;
  features: { value: string } | null;
  images: { nodes: Array<{ url: string }> };
  variants: {
    nodes: Array<{
      id: string;
      price: string;
      stock?: number;
      compareAtPrice: string | null;
      sku: string;
      image: { url: string } | null;
      selectedOptions: Array<{ name: string; value: string }>;
    }>;
  };
};
export const productTransition = (action: "exclude" | "restore") =>
  action === "exclude" ? ("ARCHIVED" as const) : ("DRAFT" as const);
export const emptyVariant = () => ({
  color: "",
  size: "",
  model: "",
  price: 0,
  compareAtPrice: 0,
  sku: "",
  image: "",
  stock: 0,
});
export const emptyProduct = (): ProductEditorData => ({
  title: "",
  description: "",
  category: "",
  brand: "",
  characteristics: "",
  status: "DRAFT",
  images: [],
  variants: [emptyVariant()],
});
export function editorFromProduct(p: AdminProduct): ProductEditorData {
  return {
    id: p.id,
    title: p.title,
    description: p.rawDescription?.value.trim() ?? p.description,
    category: p.productType,
    brand: p.vendor,
    characteristics: p.features?.value ?? "",
    status: p.status === "ACTIVE" ? "ACTIVE" : "DRAFT",
    images: p.images.nodes.map((i) => i.url),
    variants: p.variants.nodes.map((v) => ({
      id: v.id,
      color: v.selectedOptions.find((o) => o.name === "Cor")?.value ?? "Única",
      size: v.selectedOptions.find((o) => o.name === "Tamanho")?.value ?? "",
      model: v.selectedOptions.find((o) => o.name === "Modelo")?.value ?? "",
      price: Number(v.price),
      compareAtPrice: Number(v.compareAtPrice ?? 0),
      sku: v.sku ?? "",
      image: v.image?.url ?? "",
      stock: v.stock ?? 0,
    })),
  };
}
export function adminHead(title: string) {
  const full = `${title} | Administração Eletrô Móveis`;
  return {
    meta: [
      { title: full },
      { name: "description", content: `${title} da loja Eletrô Móveis Multimarcas.` },
      { property: "og:title", content: full },
      { property: "og:description", content: `${title} da loja Eletrô Móveis Multimarcas.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  };
}
