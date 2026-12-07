import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LogOut, ExternalLink, Menu, Copy, ShieldCheck, ChevronRight } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { adminLogout } from "@/lib/admin.functions";
import { adminNavigation } from "./navigation";
import { toast } from "sonner";
export function AdminShell({ name, children }: { name: string; children: ReactNode }) {
  const router = useRouter();
  const logout = useServerFn(adminLogout);
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const current = adminNavigation.find((item) => item.to === pathname.replace(/\/$/, ""));
  const title = current?.label ?? "Editar produto";
  async function signOut() {
    setLeaving(true);
    try {
      await logout();
      setOpen(false);
      await router.invalidate();
    } catch {
      toast.error("Não foi possível sair. Tente novamente.");
    } finally {
      setLeaving(false);
    }
  }
  async function copyAccess() {
    try {
      await navigator.clipboard.writeText(new URL("/admin", window.location.origin).href);
      toast.success("Link do administrador copiado");
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  }
  const menu = (
    <nav aria-label="Menu administrativo" className="space-y-6 px-3 py-5">
      {["Painel", "Minha loja", "Meu site"].map((group) => (
        <div key={group} className="space-y-1">
          <p className="px-3 pb-2 text-xs font-semibold text-sidebar-foreground/60">{group}</p>
          {adminNavigation
            .filter((item) => item.group === group)
            .map(({ to, label, icon: Icon }) => (
              <Button
                key={to}
                asChild
                variant="ghost"
                className="h-11 w-full justify-start gap-3 rounded-md px-3 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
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
        </div>
      ))}
    </nav>
  );
  const footer = (
    <div className="mt-auto space-y-1 border-t border-sidebar-border p-3">
      <Button
        variant="ghost"
        className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        onClick={copyAccess}
      >
        <Copy /> Copiar link do painel
      </Button>
      <Button
        asChild
        variant="ghost"
        className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      >
        <Link to="/" onClick={() => setOpen(false)}>
          <ExternalLink /> Ver minha loja
        </Link>
      </Button>
      <Button
        variant="ghost"
        disabled={leaving}
        className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        onClick={signOut}
      >
        <LogOut /> {leaving ? "Saindo…" : "Sair"}
      </Button>
    </div>
  );
  return (
    <div className="admin-workspace min-h-screen lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="hidden bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:overflow-y-auto">
        <div className="border-b border-sidebar-border px-6 py-7">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-sidebar-primary">
            <ShieldCheck className="size-4" /> ADMINISTRAÇÃO
          </div>
          <p className="font-display text-2xl leading-tight break-words">{name}</p>
        </div>
        {menu}
        {footer}
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b bg-card px-4 lg:px-8">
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
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-muted-foreground sm:inline">Minha loja</span>
              <ChevronRight className="hidden size-4 text-muted-foreground sm:block" />
              <span className="font-semibold">{title}</span>
            </div>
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
              {footer}
            </SheetContent>
          </Sheet>
          <Button
            variant="outline"
            size="sm"
            className="lg:hidden"
            disabled={leaving}
            onClick={signOut}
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
        <main className="mx-auto max-w-6xl px-4 py-7 pb-16 sm:px-6 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
