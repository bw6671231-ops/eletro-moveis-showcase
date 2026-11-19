import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { fetchProduct, formatBRL } from "@/lib/shopify";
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
  const { data: product, isLoading } = useQuery({ queryKey: ["product", handle], queryFn: () => fetchProduct(handle) });
  const [idx, setIdx] = useState(0);
  const addItem = useCartStore((s) => s.addItem); const loading = useCartStore((s) => s.isLoading);
  if (isLoading) return <StoreLayout><p className="p-20 text-center">Carregando…</p></StoreLayout>;
  if (!product) return <StoreLayout><p className="p-20 text-center">Produto não encontrado.</p></StoreLayout>;
  const p = product.node; const v = p.variants.edges[idx]?.node;
  return (
    <StoreLayout>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-14 md:grid-cols-2">
        <div className="grid gap-3">{p.images.edges.map((i) => <img key={i.node.url} src={i.node.url} alt={i.node.altText ?? p.title} className="w-full bg-muted object-cover" />)}</div>
        <div>
          <p className="eyebrow">{p.productType || p.vendor}</p><h1 className="mt-2 text-5xl">{p.title}</h1>
          {v && <p className="mt-4 text-2xl font-semibold">{formatBRL(v.price.amount)} {v.compareAtPrice && <s className="ml-2 text-base text-muted-foreground">{formatBRL(v.compareAtPrice.amount)}</s>}</p>}
          <p className="mt-6 whitespace-pre-line text-muted-foreground">{p.description}</p>
          {p.variants.edges.length > 1 && <div className="mt-6 flex flex-wrap gap-2">{p.variants.edges.map((e, i) => <Button key={e.node.id} variant={i === idx ? "default" : "outline"} size="sm" onClick={() => setIdx(i)}>{e.node.title}</Button>)}</div>}
          <p className="mt-4 text-sm">{v?.availableForSale ? (v.quantityAvailable != null ? `${v.quantityAvailable} em estoque` : "Disponível") : "Indisponível"}</p>
          <Button variant="hero" size="lg" className="mt-6 w-full" disabled={!v?.availableForSale || loading} onClick={async () => { if (!v) return; await addItem({ product, variantId: v.id, variantTitle: v.title, price: v.price, quantity: 1, selectedOptions: v.selectedOptions }); toast.success("Adicionado ao carrinho", { position: "top-center" }); }}>Adicionar ao carrinho</Button>
        </div>
      </section>
    </StoreLayout>
  );
}