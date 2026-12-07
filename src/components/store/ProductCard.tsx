import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatBRL, type StoreProduct } from "@/lib/store-catalog";
import { colorChoices } from "@/lib/product-variants";
import { useCartStore } from "@/stores/cartStore";

export function ProductCard({ product }: { product: StoreProduct }) {
  const addItem = useCartStore((s) => s.addItem); const loading = useCartStore((s) => s.isLoading);
  const p = product.node; const variant = p.variants.edges.find((v) => v.node.availableForSale)?.node; const image = p.images.edges[0]?.node;
  const colors = colorChoices(p).filter((c) => c.available);
  return (
    <article className="group">
      <Link to="/produto/$handle" params={{ handle: p.handle }} className="block aspect-[4/5] overflow-hidden bg-muted">
        {image ? <img src={image.url} alt={image.altText ?? p.title} loading="lazy" className="size-full object-cover transition duration-700 group-hover:scale-105" /> : <div className="grid size-full place-items-center text-sm text-muted-foreground">Sem imagem</div>}
      </Link>
      <div className="pt-4"><p className="eyebrow">{p.productType || p.vendor}</p><Link to="/produto/$handle" params={{ handle: p.handle }}><h3 className="mt-1 text-2xl">{p.title}</h3></Link><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
        <div className="mt-4 flex items-center justify-between gap-3"><span className="font-semibold">{colors.length > 1 && <span className="mr-1 text-xs font-normal text-muted-foreground">a partir de</span>}{formatBRL(p.priceRange.minVariantPrice.amount)}</span>
          <Button size="sm" variant="outline" disabled={!variant || loading} onClick={async () => { if (!variant) return; await addItem({ product, variantId: variant.id, variantTitle: variant.title, price: variant.price, quantity: 1, selectedOptions: variant.selectedOptions }); toast.success("Adicionado ao carrinho", { position: "top-center" }); }}>{loading ? <Loader2 className="animate-spin" /> : variant ? "Adicionar" : "Esgotado"}</Button>
        </div>
        {colors.length > 0 && (
          <div className="mt-3 flex items-center gap-1.5">
            {colors.slice(0, 6).map((c) => (
              <span key={c.value} title={c.value} className="size-4 shrink-0 overflow-hidden rounded-full border border-border bg-muted">
                {c.image ? <img src={c.image.url} alt={c.value} className="size-full object-cover" /> : null}
              </span>
            ))}
            {colors.length > 6 && <span className="text-xs text-muted-foreground">+{colors.length - 6}</span>}
          </div>
        )}
      </div>
    </article>
  );
}

export function EmptyProducts() {
  return <div className="border border-dashed p-12 text-center"><p className="font-display text-3xl">Nenhum produto encontrado</p><p className="mt-2 text-sm text-muted-foreground">Os produtos aparecerão aqui assim que forem cadastrados.</p></div>;
}
