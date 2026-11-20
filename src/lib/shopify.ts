export const SHOPIFY_STORE_PERMANENT_DOMAIN = "screenshot-replica-7j6hw-00ns2zzv.myshopify.com";
const SHOPIFY_API_VERSION = "2026-10";
const SHOPIFY_STOREFRONT_URL = `https://${SHOPIFY_STORE_PERMANENT_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`;
const SHOPIFY_STOREFRONT_TOKEN = "411ca9219ab97dd00ef11ce49fb3237d";

export interface ShopifyProduct {
  node: {
    id: string; title: string; description: string; handle: string; productType: string; vendor: string;
    priceRange: { minVariantPrice: { amount: string; currencyCode: string } };
    images: { edges: Array<{ node: { url: string; altText: string | null } }> };
    variants: { edges: Array<{ node: { id: string; title: string; image?: { url: string; altText: string | null } | null; price: { amount: string; currencyCode: string }; compareAtPrice: { amount: string; currencyCode: string } | null; availableForSale: boolean; quantityAvailable: number | null; selectedOptions: Array<{ name: string; value: string }> } }> };
    options: Array<{ name: string; values: string[] }>;
  };
}

const PRODUCT_FIELDS = `id title description handle productType vendor
  priceRange { minVariantPrice { amount currencyCode } }
  images(first: 100) { edges { node { url altText } } }
  variants(first: 100) { edges { node { id title image { url altText } price { amount currencyCode } compareAtPrice { amount currencyCode } availableForSale quantityAvailable selectedOptions { name value } } } }
  options { name values }`;

export const PRODUCTS_QUERY = `query GetProducts($first: Int!, $query: String) { products(first: $first, query: $query) { edges { node { ${PRODUCT_FIELDS} } } } }`;
export const PRODUCT_QUERY = `query GetProduct($handle: String!) { product(handle: $handle) { ${PRODUCT_FIELDS} } }`;

export async function storefrontApiRequest(query: string, variables: Record<string, unknown> = {}) {
  const response = await fetch(SHOPIFY_STOREFRONT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": SHOPIFY_STOREFRONT_TOKEN },
    body: JSON.stringify({ query, variables }),
  });
  if (response.status === 402) {
    if (typeof window !== "undefined") {
      const { toast } = await import("sonner");
      toast.error("Shopify: pagamento necessário", { description: "A loja precisa de um plano ativo para acessar os produtos." });
    }
    return undefined;
  }
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
  const data = await response.json();
  if (data.errors) throw new Error(`Error calling Shopify: ${data.errors.map((e: { message: string }) => e.message).join(", ")}`);
  return data;
}

export async function fetchProducts(query?: string): Promise<ShopifyProduct[]> {
  const data = await storefrontApiRequest(PRODUCTS_QUERY, { first: 50, query: query || null });
  return data?.data?.products?.edges ?? [];
}

export async function fetchProduct(handle: string): Promise<ShopifyProduct | null> {
  const data = await storefrontApiRequest(PRODUCT_QUERY, { handle });
  const node = data?.data?.product;
  return node ? { node } : null;
}

export function formatBRL(amount: string | number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(amount));
}