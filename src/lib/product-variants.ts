import type { ShopifyProduct } from "./shopify";

export function variantGallery(product: ShopifyProduct["node"], variantId: string) {
  const variant = product.variants.edges.find((edge) => edge.node.id === variantId)?.node;
  if (!variant) return product.images.edges.map((edge) => edge.node);
  const color = variant.selectedOptions.find((option) => /^(cor|color|colour)$/i.test(option.name))?.value;
  const related = color ? product.images.edges.filter((edge) => edge.node.altText?.trim().toLocaleLowerCase("pt-BR") === color.toLocaleLowerCase("pt-BR")).map((edge) => edge.node) : [];
  const images = variant.image ? [variant.image, ...related] : related;
  return images.length ? images.filter((image, i, all) => all.findIndex((other) => other.url === image.url) === i) : product.images.edges.map((edge) => edge.node);
}