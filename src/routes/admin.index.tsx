import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminHead } from "@/lib/admin-products";
import { getRouteApi } from "@tanstack/react-router";
import { adminNavigation } from "@/components/admin/navigation";
export const Route = createFileRoute("/admin/")({
  head: () => adminHead("Visão geral"),
  component: Overview,
});
function Overview() {
  const { settings } = getRouteApi("/admin").useLoaderData();
  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-5 border-b pb-8">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-muted-foreground">VISÃO GERAL</p>
          <h1 className="mt-3 text-4xl">Minha loja</h1>
          <p className="mt-3 break-words text-sm text-muted-foreground">
            {settings?.storeName ?? "Eletrô Móveis Multimarcas"}
          </p>
        </div>
        <Button asChild className="h-11">
          <Link to="/admin/adicionar">
            <Plus /> Adicionar produto
          </Link>
        </Button>
      </div>
      {[
        { group: "Minha loja", heading: "Produtos e pedidos" },
        { group: "Meu site", heading: "Sua vitrine e seus dados" },
      ].map(({ group, heading }) => (
        <section key={group}>
          <h2 className="mb-5 text-2xl">{heading}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {adminNavigation
              .filter((item) => item.group === group)
              .map(({ to, label, detail, icon: Icon }) => (
                <Button
                  key={to}
                  asChild
                  variant="outline"
                  className="group h-auto min-h-36 items-start justify-start whitespace-normal rounded-md bg-card p-5 text-left hover:border-gold"
                >
                  <Link to={to} className="flex flex-col gap-4">
                    <div className="flex w-full items-center justify-between">
                      <Icon className="size-5 text-walnut" />
                      <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none" />
                    </div>
                    <div>
                      <h3 className="font-sans text-base font-semibold">{label}</h3>
                      <p className="mt-1 text-xs font-normal leading-relaxed text-muted-foreground">
                        {detail}
                      </p>
                    </div>
                  </Link>
                </Button>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
