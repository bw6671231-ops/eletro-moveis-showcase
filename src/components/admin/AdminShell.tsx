import { Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  LayoutDashboard,
  ClipboardList,
  Package,
  Plus,
  Trash2,
  Settings,
  PanelsTopLeft,
  CreditCard,
  LogOut,
  ExternalLink,
  Menu,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { adminLogout } from "@/lib/admin.functions";
const navigation = [
  { to: "/admin", label: "Visão geral", icon: LayoutDashboard },
  { to: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
  { to: "/admin/produtos", label: "Produtos", icon: Package },
  { to: "/admin/adicionar", label: "Adicionar produto", icon: Plus },
  { to: "/admin/excluidos", label: "Excluídos", icon: Trash2 },
  { to: "/admin/personalizar", label: "Personalizar meu site", icon: PanelsTopLeft },
  { to: "/admin/configuracoes", label: "Configurações", icon: Settings },
  { to: "/admin/pagamentos", label: "Pagamentos", icon: CreditCard },
] as const;
export function AdminShell({ name, children }: { name: string; children: ReactNode }) {
  const router = useRouter();
  const logout = useServerFn(adminLogout);
  const [open, setOpen] = useState(false);
  const menu = (
    <nav aria-label="Menu administrativo" className="flex flex-col gap-1 p-3">
      {navigation.map(({ to, label, icon: Icon }) => (
        <Button
          key={to}
          asChild
          variant="ghost"
          className="h-11 justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <Link
            to={to}
            onClick={() => setOpen(false)}
            activeOptions={{ exact: true }}
            activeProps={{ className: "bg-sidebar-accent text-sidebar-primary" }}
          >
            <Icon />
            {label}
          </Link>
        </Button>
      ))}
    </nav>
  );
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="hidden lg:block bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div className="border-b border-sidebar-border px-5 py-6">
          <p className="text-xs font-semibold text-sidebar-primary">ADMINISTRAÇÃO</p>
          <p className="mt-2 font-display text-2xl leading-tight">{name}</p>
        </div>
        {menu}
        <div className="hidden space-y-2 border-t border-sidebar-border p-4 lg:block">
          <Button
            asChild
            variant="ghost"
            className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <Link to="/">
              <ExternalLink />
              Ver minha loja
            </Link>
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            onClick={async () => {
              await logout();
              await router.invalidate();
            }}
          >
            <LogOut />
            Sair
          </Button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex h-16 items-center justify-between border-b bg-card px-5 lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              aria-label="Abrir menu administrativo"
              className="lg:hidden"
              onClick={() => setOpen(true)}
            >
              <Menu />
            </Button>
            <p className="text-sm text-muted-foreground">Painel da loja</p>
          </div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetContent
              side="left"
              aria-describedby={undefined}
              className="w-[min(300px,90vw)] overflow-y-auto border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
            >
              <SheetTitle className="border-b border-sidebar-border px-5 pb-6 pt-12 font-display text-2xl text-sidebar-foreground">
                {name}
              </SheetTitle>
              {menu}
              <Button
                asChild
                variant="ghost"
                className="mx-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              >
                <Link to="/" onClick={() => setOpen(false)}>
                  <ExternalLink />
                  Ver loja
                </Link>
              </Button>
            </SheetContent>
          </Sheet>
          <Button
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={async () => {
              await logout();
              await router.invalidate();
            }}
          >
            <LogOut />
            Sair
          </Button>
          <Button asChild variant="outline" size="sm" className="hidden lg:inline-flex">
            <Link to="/">
              <ExternalLink />
              Ver loja
            </Link>
          </Button>
        </header>
        <main className="mx-auto max-w-6xl p-5 pb-16 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
