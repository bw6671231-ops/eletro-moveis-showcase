import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { productEditorSchema, productTransition, type AdminProduct } from "./admin-products";
const fields = `id title status productType vendor description descriptionHtml rawDescription: metafield(namespace: "eletro", key: "description") { value } features: metafield(namespace: "eletro", key: "characteristics") { value } images(first: 100) { nodes { url } } variants(first: 100) { nodes { id price compareAtPrice sku image { url } selectedOptions { name value } } }`;
const identifier = z.string().regex(/^gid:\/\/shopify\/Product\/\d+$/);

export const listAdminProducts = createServerFn({ method: "GET" })
  .inputValidator((d: { excluded: boolean; search: string; cursor: string | null }) =>
    z
      .object({ excluded: z.boolean(), search: z.string().max(200), cursor: z.string().nullable() })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { requireProductAdmin } = await import("./admin-session.server");
    await requireProductAdmin(process.env["SESSION_SECRET"]!);
    const id = process.env["SHOPIFY_ADMIN_CLIENT_ID"];
    const secret = process.env["SHOPIFY_ADMIN_CLIENT_SECRET"];
    if (!id || !secret)
      return {
        configured: false,
        products: [] as AdminProduct[],
        hasNextPage: false,
        endCursor: null as string | null,
      };
    const { shopifyAdminRequest } = await import("./shopify-admin.server");
    const search = data.search.replace(/["\\]/g, "");
    const result = await shopifyAdminRequest<{
      products: {
        nodes: AdminProduct[];
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
      };
    }>(
      id,
      secret,
      `query($query: String!, $after: String) { products(first: 25, after: $after, query: $query, sortKey: UPDATED_AT, reverse: true) { nodes { ${fields} } pageInfo { hasNextPage endCursor } } }`,
      {
        query: `${data.excluded ? "status:archived" : "(status:active OR status:draft)"}${search ? ` AND title:*${search}*` : ""}`,
        after: data.cursor,
      },
    );
    return { configured: true, products: result.products.nodes, ...result.products.pageInfo };
  });
export const getAdminProduct = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => ({ id: identifier.parse(d.id) }))
  .handler(async ({ data }) => {
    const { requireProductAdmin } = await import("./admin-session.server");
    await requireProductAdmin(process.env["SESSION_SECRET"]!);
    const id = process.env["SHOPIFY_ADMIN_CLIENT_ID"];
    const secret = process.env["SHOPIFY_ADMIN_CLIENT_SECRET"];
    if (!id || !secret) throw new Error("A gestão de produtos ainda não está conectada.");
    const { shopifyAdminRequest } = await import("./shopify-admin.server");
    const result = await shopifyAdminRequest<{ product: AdminProduct | null }>(
      id,
      secret,
      `query($id: ID!) { product(id: $id) { ${fields} } }`,
      { id: data.id },
    );
    if (!result.product || result.product.status === "ARCHIVED")
      throw new Error("Produto indisponível para edição. Restaure-o em Excluídos.");
    return result.product;
  });
export const saveAdminProduct = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => productEditorSchema.parse(d))
  .handler(async ({ data }) => {
    const { requireProductAdmin } = await import("./admin-session.server");
    await requireProductAdmin(process.env["SESSION_SECRET"]!);
    const id = process.env["SHOPIFY_ADMIN_CLIENT_ID"];
    const secret = process.env["SHOPIFY_ADMIN_CLIENT_SECRET"];
    if (!id || !secret)
      throw new Error("Reivindique a loja e conecte as credenciais próprias para salvar produtos.");
    if (data.id) identifier.parse(data.id);
    const { shopifyAdminRequest } = await import("./shopify-admin.server");
    const optionNames = [
      "Cor",
      ...(data.variants.some((v) => v.size) ? ["Tamanho"] : []),
      ...(data.variants.some((v) => v.model) ? ["Modelo"] : []),
    ];
    const optionValue = (v: (typeof data.variants)[number], name: string) =>
      name === "Cor" ? v.color : name === "Tamanho" ? v.size || "Único" : v.model || "Único";
    const escape = (value: string) =>
      value.replace(
        /[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
      );
    const files = [
      ...new Set([...data.images, ...data.variants.map((v) => v.image).filter(Boolean)]),
    ].map((url) => ({
      originalSource: url,
      contentType: "IMAGE",
      alt: data.variants.find((v) => v.image === url)?.color ?? data.title,
    }));
    const input = {
      ...(data.id ? { id: data.id } : {}),
      title: data.title,
      descriptionHtml: `<p>${escape(data.description).replace(/\n/g, "<br>")}</p><p>${escape(data.characteristics).replace(/\n/g, "<br>")}</p>`,
      productType: data.category,
      vendor: data.brand,
      status: data.status,
      metafields: [
        {
          namespace: "eletro",
          key: "characteristics",
          type: "multi_line_text_field",
          value: data.characteristics || " ",
        },
        {
          namespace: "eletro",
          key: "description",
          type: "multi_line_text_field",
          value: data.description || " ",
        },
      ],
      files,
      productOptions: optionNames.map((name, i) => ({
        name,
        position: i + 1,
        values: [...new Set(data.variants.map((v) => optionValue(v, name)))].map((name) => ({
          name,
        })),
      })),
      variants: data.variants.map((v) => ({
        ...(v.id ? { id: v.id } : {}),
        price: v.price.toFixed(2),
        compareAtPrice: v.compareAtPrice ? v.compareAtPrice.toFixed(2) : null,
        sku: v.sku,
        optionValues: optionNames.map((name) => ({ optionName: name, name: optionValue(v, name) })),
        ...(v.image
          ? { file: { originalSource: v.image, contentType: "IMAGE", alt: v.color } }
          : {}),
      })),
    };
    const result = await shopifyAdminRequest<{
      productSet: { product: { id: string } | null; userErrors: Array<{ message: string }> };
    }>(
      id,
      secret,
      `mutation($input: ProductSetInput!) { productSet(input: $input, synchronous: true) { product { id } userErrors { message } } }`,
      { input },
    );
    if (result.productSet.userErrors.length || !result.productSet.product)
      throw new Error("Produto não salvo. Confira as variações, fotos e permissões da loja.");
    // Publish only to the actual Lovable channel; never assume Online Store is sufficient.
    if (data.status === "ACTIVE") {
      const publications = await shopifyAdminRequest<{
        publications: { nodes: Array<{ id: string; name: string }> };
      }>(id, secret, "query { publications(first: 50) { nodes { id name } } }", {});
      const channel = publications.publications.nodes.find((p) =>
        p.name.toLowerCase().includes("lovable"),
      );
      if (!channel)
        return {
          id: result.productSet.product.id,
          warning: "Produto salvo, mas o canal Lovable não está disponível para publicação.",
        };
      const published = await shopifyAdminRequest<{
        publishablePublish: { userErrors: unknown[] };
      }>(
        id,
        secret,
        "mutation($id: ID!, $input: [PublicationInput!]!) { publishablePublish(id: $id, input: $input) { userErrors { message } } }",
        { id: result.productSet.product.id, input: [{ publicationId: channel.id }] },
      );
      if (published.publishablePublish.userErrors.length)
        return {
          id: result.productSet.product.id,
          warning: "Produto salvo, mas a publicação na vitrine não foi concluída.",
        };
    }
    return { id: result.productSet.product.id, warning: null };
  });
export const changeProductStatus = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ id: identifier, action: z.enum(["exclude", "restore"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { requireProductAdmin } = await import("./admin-session.server");
    await requireProductAdmin(process.env["SESSION_SECRET"]!);
    const id = process.env["SHOPIFY_ADMIN_CLIENT_ID"];
    const secret = process.env["SHOPIFY_ADMIN_CLIENT_SECRET"];
    if (!id || !secret) throw new Error("A gestão de produtos ainda não está conectada.");
    const { shopifyAdminRequest } = await import("./shopify-admin.server");
    const result = await shopifyAdminRequest<{
      productUpdate: { product: { id: string } | null; userErrors: unknown[] };
    }>(
      id,
      secret,
      "mutation($product: ProductUpdateInput!) { productUpdate(product: $product) { product { id } userErrors { message } } }",
      { product: { id: data.id, status: productTransition(data.action) } },
    );
    if (!result.productUpdate.product || result.productUpdate.userErrors.length)
      throw new Error("Não foi possível alterar o produto.");
    return { ok: true };
  });
