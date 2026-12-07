import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/store-catalog";
import { fetchProduct } from "@/lib/catalog.functions";
import { colorChoices, colorGallery, colorOptionName, selectVariant } from "@/lib/product-variants";
import { useCartStore } from "@/stores/cartStore";

export const Route = createFileRoute("/produto/$handle")({
  head: () => ({ meta: [
    { title: "Produto | Eletrô Móveis Multimarcas" },
    { name: "description", content: "Detalhes do produto na Eletrô Móveis Multimarcas." },
    { property: "og:title", content: "Produto | Eletrô Móveis Multimarcas" },
    { property: "og:description", content: "Detalhes do produto na Eletrô Móveis Multimarcas." },
    { property: "og:type", content: "product" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Produto,
});

function Produto() {
  const { handle } = Route.useParams();
  const { data: product, isLoading } = useQuery({ queryKey: ["product", handle], queryFn: () => fetchProduct({ data: { handle } }) });
  const [pickedColor, setPickedColor] = useState<string | null>(null);
  const [pickedOthers, setPickedOthers] = useState<Record<string, string>>({});
  const [shot, setShot] = useState(0);
  const addItem = useCartStore((s) => s.addItem); const loading = useCartStore((s) => s.isLoading);

  if (isLoading) return <StoreLayout><p className="p-20 text-center">Carregando…</p></StoreLayout>;
  if (!product) return <StoreLayout><p className="p-20 text-center">Produto não encontrado.</p></StoreLayout>;

  const p = product.node;
  const colors = colorChoices(p);
  const colorName = colorOptionName(p);
  const activeColor = pickedColor && colors.some((c) => c.value === pickedColor)
    ? pickedColor
    : (colors.find((c) => c.available)?.value ?? colors[0]?.value ?? null);
  const otherOptions = p.options.filter((o) => o.name !== colorName);
  const others = Object.fromEntries(otherOptions.map((o) => [o.name, pickedOthers[o.name] ?? o.values[0] ?? ""]));
  const variant = selectVariant(p, activeColor, others);
  const gallery = colorGallery(p, activeColor);
  const image = gallery[Math.min(shot, gallery.length - 1)] ?? gallery[0];
  const colorChoice = colors.find((c) => c.value === activeColor);
  const price = variant?.price ?? colorChoice?.price ?? p.priceRange.minVariantPrice;
  const compareAt = variant?.compareAtPrice ?? null;
  const stock = variant?.availableForSale
    ? variant.quantityAvailable != null ? `${variant.quantityAvailable} em estoque` : "Disponível para compra"
    : "Sem estoque nesta combinação";

  return (
    <StoreLayout>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-14 md:grid-cols-2">
        <div className="space-y-3">
          <div className="aspect-[4/5] overflow-hidden bg-muted">
            {image ? <img src={image.url} alt={image.altText ?? `${p.title}${activeColor ? ` — ${activeColor}` : ""}`} className="size-full object-cover" /> : <div className="grid size-full place-items-center text-sm text-muted-foreground">Sem imagem</div>}
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {gallery.map((g, i) => (
                <button key={`${g.url}-${i}`} type="button" onClick={() => setShot(i)} aria-label={`Ver foto ${i + 1}`}
                  className={`size-20 shrink-0 overflow-hidden border bg-muted ${i === Math.min(shot, gallery.length - 1) ? "border-gold" : "border-transparent"}`}>
                  <img src={g.url} alt={g.altText ?? p.title} className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className="eyebrow">{p.productType || p.vendor}</p>
          <h1 className="mt-2 text-5xl">{p.title}</h1>
          <p className="mt-4 text-3xl font-semibold">{formatBRL(price.amount)}</p>
          {compareAt && <p className="mt-1 text-sm text-muted-foreground"><s>{formatBRL(compareAt.amount)}</s> <span className="text-gold">economia de {formatBRL(Number(compareAt.amount) - Number(price.amount))}</span></p>}
          <p className="mt-6 whitespace-pre-line text-muted-foreground">{p.description}</p>

          {colors.length > 0 && (
            <div className="mt-8">
              <p className="eyebrow">Cor · cada cor tem preço e fotos próprios</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {colors.map((c) => (
                  <button key={c.value} type="button" onClick={() => { setPickedColor(c.value); setShot(0); }}
                    className={`flex items-center gap-3 border p-3 text-left transition ${activeColor === c.value ? "border-gold bg-secondary/60" : "border-border hover:border-gold/60"}`}>
                    <span className="size-12 shrink-0 overflow-hidden rounded-full border bg-muted">
                      {c.image ? <img src={c.image.url} alt={c.value} className="size-full object-cover" /> : <span className="block size-full bg-foreground/10" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{c.value}</span>
                      <span className="block text-sm text-muted-foreground">{formatBRL(c.price.amount)}{c.available ? "" : " · esgotado"}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {otherOptions.map((o) => (
            <div key={o.name} className="mt-6">
              <p className="eyebrow">{o.name}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {o.values.map((value) => (
                  <Button key={value} variant={others[o.name] === value ? "default" : "outline"} size="sm"
                    onClick={() => { setPickedOthers((current) => ({ ...current, [o.name]: value })); setShot(0); }}>{value}</Button>
                ))}
              </div>
            </div>
          ))}

          <p className="mt-5 text-sm">{stock}</p>
          <Button variant="hero" size="lg" className="mt-6 w-full" disabled={!variant?.availableForSale || loading}
            onClick={async () => {
              if (!variant) return;
              await addItem({ product, variantId: variant.id, variantTitle: variant.title, price: variant.price, quantity: 1, selectedOptions: variant.selectedOptions });
              toast.success("Adicionado ao carrinho", { position: "top-center" });
            }}>
            {loading ? "Adicionando…" : variant?.availableForSale ? "Adicionar ao carrinho" : "Indisponível"}
          </Button>
        </div>
      </section>
    </StoreLayout>
  );
}
