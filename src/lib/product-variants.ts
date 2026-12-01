import type { ShopifyProduct } from "./shopify";

type Variant = ShopifyProduct["node"]["variants"]["edges"][number]["node"];
type Image = ShopifyProduct["node"]["images"]["edges"][number]["node"];
type Money = { amount: string; currencyCode: string };

const COLOR_NAMES = /^(cor|color|colour)$/i;

const lower = (value: string) => value.trim().toLocaleLowerCase("pt-BR");

export function colorOptionName(product: ShopifyProduct["node"]) {
  return product.options.find((option) => COLOR_NAMES.test(option.name.trim()))?.name ?? null;
}

export function variantsOfColor(product: ShopifyProduct["node"], color: string) {
  const name = colorOptionName(product);
  if (!name) return [];
  return product.variants.edges
    .map((edge) => edge.node)
    .filter((variant) => variant.selectedOptions.some((o) => o.name === name && o.value === color));
}

export function colorImage(product: ShopifyProduct["node"], color: string): Image | null {
  const fromVariant = variantsOfColor(product, color).find((variant) => variant.image)?.image;
  if (fromVariant) return fromVariant;
  const match = product.images.edges.find((edge) => lower(edge.node.altText ?? "") === lower(color));
  return match?.node ?? null;
}

export interface ColorChoice {
  value: string;
  price: Money;
  available: boolean;
  image: Image | null;
  variants: Variant[];
}

export function colorChoices(product: ShopifyProduct["node"]): ColorChoice[] {
  const name = colorOptionName(product);
  const option = name ? product.options.find((o) => o.name === name) : undefined;
  if (!name || !option) return [];
  return option.values.map((value) => {
    const variants = variantsOfColor(product, value);
    const price = variants.reduce<Money | null>(
      (min, variant) => (min === null || Number(variant.price.amount) < Number(min.amount) ? variant.price : min),
      null,
    );
    return {
      value,
      variants,
      price: price ?? product.priceRange.minVariantPrice,
      available: variants.some((variant) => variant.availableForSale),
      image: colorImage(product, value),
    };
  });
}

export function colorGallery(product: ShopifyProduct["node"], color: string | null): Image[] {
  const all = product.images.edges.map((edge) => edge.node);
  if (!color) return all;
  const fromVariants = variantsOfColor(product, color).map((variant) => variant.image).filter((image): image is Image => !!image);
  const named = all.filter((image) => lower(image.altText ?? "") === lower(color));
  const merged = [...fromVariants, ...named].filter(
    (image, index, list) => list.findIndex((other) => other.url === image.url) === index,
  );
  return merged.length ? merged : all;
}

export function selectVariant(
  product: ShopifyProduct["node"],
  color: string | null,
  others: Record<string, string>,
): Variant | null {
  const name = colorOptionName(product);
  const matched = product.variants.edges
    .map((edge) => edge.node)
    .find(
      (variant) =>
        (!name || !color || variant.selectedOptions.some((o) => o.name === name && o.value === color)) &&
        Object.entries(others).every(([optionName, value]) =>
          variant.selectedOptions.some((o) => o.name === optionName && o.value === value),
        ),
    );
  return matched ?? null;
}

export function lowestPrice(product: ShopifyProduct["node"]) {
  return product.priceRange.minVariantPrice;
}
