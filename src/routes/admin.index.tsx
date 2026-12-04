import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Package,
  ClipboardList,
  Plus,
  Trash2,
  PanelsTopLeft,
  Settings,
  CreditCard,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminHead } from "@/lib/admin-products";
export const Route = createFileRoute("/admin/")({
  head: () => adminHead("Visão geral"),
  component: Overview,
});
const areas = [
  {
    to: "/admin/pedidos",
    title: "Pedidos",
    description: "Pedidos e fichas completas dos clientes.",
    icon: ClipboardList,
  },
  {
    to: "/admin/adicionar",
    title: "Adicionar produto",
    description: "Nome, características, fotos e variações.",
    icon: Plus,
  },
  {
    to: "/admin/produtos",
    title: "Produtos",
    description: "Consultar e editar seu catálogo.",
    icon: Package,
  },
  {
    to: "/admin/excluidos",
    title: "Excluídos",
    description: "Produtos removidos e restauração.",
    icon: Trash2,
  },
  {
    to: "/admin/personalizar",
    title: "Personalizar meu site",
    description: "Logo, fotos, animação e textos.",
    icon: PanelsTopLeft,
  },
  {
    to: "/admin/configuracoes",
    title: "Configurações",
    description: "Dados da loja e atendimento.",
    icon: Settings,
  },
  {
    to: "/admin/pagamentos",
    title: "Pagamentos",
    description: "Chave Pix e instruções de pagamento.",
    icon: CreditCard,
  },
] as const;
function Overview() {
  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-muted-foreground">Eletrô Móveis Multimarcas</p>
        <h1 className="mt-2 text-4xl">Visão geral</h1>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {areas.map(({ to, title, description, icon: Icon }) => (
          <article key={to} className="flex flex-col items-start gap-4 rounded border bg-card p-5">
            <Icon className="size-6 text-walnut" />
            <div>
              <h2 className="text-2xl">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
            </div>
            <Button asChild variant="link" className="mt-auto px-0">
              <Link to={to}>
                Abrir
                <ArrowUpRight />
              </Link>
            </Button>
          </article>
        ))}
      </div>
    </div>
  );
}
