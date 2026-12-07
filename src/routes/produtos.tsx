import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { StoreLayout } from "@/components/store/StoreLayout";
import { ProductCard, EmptyProducts } from "@/components/store/ProductCard";
import { fetchProducts } from "@/lib/catalog.functions";

export const Route = createFileRoute("/produtos")({
  validateSearch: (s: Record<string, unknown>) => ({ q: typeof s["q"] === "string" ? s["q"] : undefined }),
  head: () => ({ meta: [
    { title: "Produtos | Eletrô Móveis Multimarcas" },
    { name: "description", content: "Móveis e eletrodomésticos em Várzea, RN." },
    { property: "og:title", content: "Produtos | Eletrô Móveis Multimarcas" },
    { property: "og:description", content: "Móveis e eletrodomésticos em Várzea, RN." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Produtos,
});

function Produtos() {
  const { q } = Route.useSearch();
  const { data, isLoading } = useQuery({ queryKey: ["products", q], queryFn: () => fetchProducts({ data: { search: q ?? "" } }) });
  return (
    <StoreLayout>
      <section className="mx-auto max-w-7xl px-5 py-14">
        <p className="eyebrow">Catálogo</p><h1 className="mt-2 text-5xl">{q ? `Resultados para “${q}”` : "Todos os produtos"}</h1>
        <div className="mt-10">{isLoading ? <p className="text-muted-foreground">Carregando…</p> : data?.length ? <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">{data.map((p) => <ProductCard key={p.node.id} product={p} />)}</div> : <EmptyProducts />}</div>
      </section>
    </StoreLayout>
  );
}