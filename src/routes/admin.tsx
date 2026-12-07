import { createFileRoute, Outlet, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { LockKeyhole, Eye, EyeOff, ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { adminLogin, adminStatus, getAdminSettings } from "@/lib/admin.functions";
import { defaultSettings } from "@/lib/site-settings";
import { adminHead } from "@/lib/admin-products";
import { AdminShell } from "@/components/admin/AdminShell";
export const Route = createFileRoute("/admin")({
  head: () => adminHead("Painel da loja"),
  ssr: false,
  loader: async () => {
    const { admin } = await adminStatus();
    return {
      admin,
      settings: admin ? { ...defaultSettings, ...(await getAdminSettings()) } : null,
    };
  },
  component: Admin,
});
function Admin() {
  const { admin, settings } = Route.useLoaderData();
  return admin && settings ? (
    <AdminShell name={settings.storeName}>
      <Outlet />
    </AdminShell>
  ) : (
    <Login />
  );
}
function Login() {
  const router = useRouter();
  const login = useServerFn(adminLogin);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <div className="admin-workspace flex min-h-screen flex-col bg-card">
      <header className="flex items-center justify-between gap-4 border-b px-5 py-5 sm:px-10">
        <p className="font-display text-xl leading-tight sm:text-2xl">
          Eletrô Móveis{" "}
          <span className="block font-sans text-xs text-muted-foreground">Multimarcas</span>
        </p>
        <Button asChild variant="ghost" size="sm">
          <Link to="/">
            <ArrowLeft /> Ver loja
          </Link>
        </Button>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
        <form
          className="w-full space-y-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            const password = String(new FormData(e.currentTarget).get("password") ?? "");
            try {
              const r = await login({ data: { password } });
              if (r.ok) await router.invalidate();
              else setError("Senha incorreta");
            } catch {
              setError("Não foi possível entrar. Tente novamente.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <div>
            <div className="mb-6 grid size-12 place-items-center rounded-md border bg-secondary text-primary">
              <LockKeyhole className="size-5" />
            </div>
            <p className="mb-3 text-xs font-semibold text-muted-foreground">
              PAINEL DO PROPRIETÁRIO
            </p>
            <h1 className="text-4xl">Administração</h1>
            <p className="mt-3 text-sm text-muted-foreground">Eletrô Móveis Multimarcas</p>
          </div>
          <label className="block space-y-2 text-sm">
            <span className="font-semibold">Senha de acesso</span>
            <div className="relative">
              <input
                required
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                aria-label="Senha"
                className="w-full rounded-md border bg-background py-3 pl-3 pr-12 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1"
                aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </Button>
            </div>
          </label>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="h-12 w-full justify-between">
            {busy ? "Entrando…" : "Entrar no painel"}
            <ArrowRight />
          </Button>
        </form>
        <p className="mt-8 flex items-center gap-2 border-t pt-6 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 shrink-0" /> Acesso exclusivo do administrador
        </p>
      </main>
      <footer className="px-6 pb-6 text-center text-xs text-muted-foreground">
        Eletrô Móveis Multimarcas · Administração
      </footer>
    </div>
  );
}
