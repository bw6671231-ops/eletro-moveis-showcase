import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { ProductCard, EmptyProducts } from "@/components/store/ProductCard";
import { Button } from "@/components/ui/button";
import { fetchProducts } from "@/lib/catalog.functions";
import { settingsQuery, defaultSettings, type SiteSettings } from "@/lib/site-settings";
import hero from "@/assets/furniture-hero.asset.json";
import sala from "@/assets/sala.asset.json";
import quarto from "@/assets/quarto.asset.json";
import jantar from "@/assets/jantar.asset.json";
import cozinha from "@/assets/cozinha.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Eletrô Móveis Multimarcas | Móveis em Várzea, RN" },
    { name: "description", content: "Móveis, colchões e eletrodomésticos em Várzea, Rio Grande do Norte." },
    { property: "og:title", content: "Eletrô Móveis Multimarcas" },
    { property: "og:description", content: "Móveis, colchões e eletrodomésticos em Várzea, Rio Grande do Norte." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

const cats = [["Sala", "sofá", sala.url], ["Quarto", "cama", quarto.url], ["Jantar", "mesa", jantar.url], ["Eletrodomésticos", "geladeira", cozinha.url]] as const;

function Hero({ s }: { s: SiteSettings }) {
  const slides = s.heroImages.length ? s.heroImages : [hero.url];
  const animated = s.heroAnimated && slides.length > 1;
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!animated) return;
    const timer = setInterval(() => setIndex((v) => (v + 1) % slides.length), Math.min(15, Math.max(3, s.heroInterval)) * 1000);
    return () => clearInterval(timer);
  }, [animated, slides.length, s.heroInterval]);
  const active = animated ? Math.min(index, slides.length - 1) : 0;
  return (
    <section className="relative min-h-[82vh] overflow-hidden">
      {slides.map((url, i) => (
        <img key={`${url}-${i}`} src={url} alt={i === active ? "Ambiente da Eletrô Móveis Multimarcas" : ""}
          className={`absolute inset-0 size-full object-cover transition-opacity duration-1000 ${i === active ? "opacity-100" : "opacity-0"}`} />
      ))}
      <div className="relative mx-auto flex min-h-[82vh] max-w-7xl items-center px-5">
        <div className="rise max-w-xl bg-background/85 p-8 backdrop-blur-sm md:p-12">
          <p className="eyebrow">Várzea · Rio Grande do Norte</p>
          <h1 className="mt-4 text-5xl leading-[1.02] md:text-7xl">{s.heroTitle}</h1>
          <p className="mt-6 text-muted-foreground">{s.heroText}</p>
          <Button variant="hero" size="lg" className="mt-8" asChild><Link to="/produtos" search={{ q: undefined }}>Ver produtos</Link></Button>
        </div>
      </div>
      {animated && slides.length > 1 && (
        <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 gap-2">
          {slides.map((url, i) => (
            <button key={`dot-${url}-${i}`} type="button" onClick={() => setIndex(i)} aria-label={`Ver ambiente ${i + 1}`}
              className={`size-2.5 rounded-full transition ${i === active ? "bg-gold" : "bg-background/60 hover:bg-background"}`} />
          ))}
        </div>
      )}
    </section>
  );
}

function Index() {
  const s = useQuery(settingsQuery).data ?? defaultSettings;
  const { data: products, isLoading } = useQuery({ queryKey: ["products", undefined], queryFn: () => fetchProducts({ data: { search: "" } }) });
  return (
    <StoreLayout>
      <Hero s={s} />
      <section className="mx-auto max-w-7xl px-5 py-20">
        <p className="eyebrow">Ambientes</p><h2 className="mt-2 text-5xl">Categorias em destaque</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{cats.map(([name, q, url]) => (
          <Link key={name} to="/produtos" search={{ q }} className="group relative aspect-[3/4] overflow-hidden"><img src={url} alt={name} loading="lazy" className="size-full object-cover transition duration-700 group-hover:scale-105" /><span className="absolute inset-x-0 bottom-0 bg-background/90 p-4 font-display text-2xl">{name}</span></Link>
        ))}</div>
      </section>
      <section className="bg-secondary"><div className="mx-auto max-w-7xl px-5 py-20">
        <p className="eyebrow">Novidades</p><h2 className="mt-2 text-5xl">Produtos recém-adicionados</h2>
        <div className="mt-10">{isLoading ? <p>Carregando…</p> : products?.length ? <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">{products.slice(0, 6).map((p) => <ProductCard key={p.node.id} product={p} />)}</div> : <EmptyProducts />}</div>
      </div></section>
      <section className="mx-auto max-w-4xl px-5 py-24 text-center"><p className="eyebrow">Atendimento</p><h2 className="mt-3 text-5xl">{s.promoTitle}</h2><p className="mt-5 text-muted-foreground">{s.promoText}</p></section>
    </StoreLayout>
  );
}
