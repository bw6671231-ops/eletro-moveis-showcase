import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { StoreLayout } from "@/components/store/StoreLayout";
import { settingsQuery, defaultSettings } from "@/lib/site-settings";

export const Route = createFileRoute("/sobre")({
  head: () => ({ meta: [
    { title: "A loja | Eletrô Móveis Multimarcas" },
    { name: "description", content: "Conheça a Eletrô Móveis Multimarcas em Várzea, RN." },
    { property: "og:title", content: "A loja | Eletrô Móveis Multimarcas" },
    { property: "og:description", content: "Conheça a Eletrô Móveis Multimarcas em Várzea, RN." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Sobre,
});

function Sobre() {
  const s = useQuery(settingsQuery).data ?? defaultSettings;
  return <StoreLayout><section className="mx-auto max-w-3xl px-5 py-20"><p className="eyebrow">A loja</p><h1 className="mt-2 text-5xl">{s.storeName}</h1><p className="mt-6 text-lg text-muted-foreground">{s.about}</p><p className="mt-6">{s.address}</p></section></StoreLayout>;
}