import { createFileRoute, Outlet, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { LockKeyhole } from "lucide-react";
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
  return (
    <div className="grid min-h-screen place-items-center px-5">
      <form
        className="w-full max-w-sm space-y-5"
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
        <LockKeyhole className="size-8 text-walnut" />
        <h1 className="text-4xl">Administração</h1>
        <label className="block space-y-2 text-sm">
          <span>Senha</span>
          <input
            required
            name="password"
            type="password"
            autoComplete="current-password"
            aria-label="Senha"
            className="w-full border bg-background px-3 py-3"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Entrando…" : "Entrar"}
        </Button>
      </form>
    </div>
  );
}
