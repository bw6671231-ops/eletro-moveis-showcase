import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminLogin, adminLogout, adminStatus, getAdminSettings, saveAdminSettings } from "@/lib/admin.functions";
import { defaultSettings, type SiteSettings } from "@/lib/site-settings";
import { siteSettingsSchema } from "@/lib/store-schemas";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [
    { title: "Administração | Eletrô Móveis" }, { name: "description", content: "Área administrativa da loja." },
    { property: "og:title", content: "Administração | Eletrô Móveis" }, { property: "og:description", content: "Área administrativa da loja." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  ssr: false,
  loader: async () => {
    const { admin } = await adminStatus();
    return { admin, settings: admin ? { ...defaultSettings, ...(await getAdminSettings()) } : null };
  },
  component: Admin,
});

const fields: Array<[keyof SiteSettings, string, boolean?]> = [
  ["storeName", "Nome da loja"], ["whatsapp", "WhatsApp (com DDD)"], ["phone", "Telefone"], ["address", "Endereço"], ["hours", "Horário de atendimento"],
  ["instagram", "Link do Instagram"], ["facebook", "Link do Facebook"], ["heroTitle", "Título da página inicial"], ["heroText", "Texto da página inicial", true],
  ["about", "Sobre a loja", true], ["promoTitle", "Título do destaque"], ["promoText", "Texto do destaque", true],
  ["pixKeyType", "Tipo da chave Pix"], ["pixKey", "Chave Pix"], ["pixBeneficiary", "Nome do recebedor Pix"], ["pixBank", "Banco"], ["pixInstructions", "Instruções do Pix", true],
];

function Admin() {
  const { admin, settings } = Route.useLoaderData();
  return <div className="mx-auto max-w-3xl px-5 py-16">{admin && settings ? <Panel initial={settings} /> : <Login />}</div>;
}

function Login() {
  const router = useRouter();
  const login = useServerFn(adminLogin);
  const [err, setErr] = useState(false);
  return (
    <form className="mx-auto max-w-sm space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      const password = String(new FormData(e.currentTarget).get("password") ?? "");
      const r = await login({ data: { password } });
      if (r.ok) router.invalidate(); else setErr(true);
    }}>
      <h1 className="text-4xl">Administração</h1>
      <input name="password" type="password" autoComplete="current-password" placeholder="Senha" aria-label="Senha" className="w-full border bg-background px-3 py-2" />
      {err && <p className="text-sm text-destructive">Senha incorreta</p>}
      <Button type="submit" className="w-full">Entrar</Button>
    </form>
  );
}

function Panel({ initial }: { initial: SiteSettings }) {
  const router = useRouter();
  const qc = useQueryClient();
  const save = useServerFn(saveAdminSettings);
  const logout = useServerFn(adminLogout);
  const [s, setS] = useState<SiteSettings>(initial);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const cleaned: SiteSettings = { ...s, heroImages: s.heroImages.map((u) => u.trim()).filter((u) => u.length > 0) };
    const parsed = siteSettingsSchema.safeParse(cleaned);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Confira os dados informados", { position: "top-center" });
      return;
    }
    setBusy(true);
    try {
      await save({ data: parsed.data });
      setS(parsed.data);
      await qc.invalidateQueries({ queryKey: ["site-settings"] });
      toast.success("Configurações salvas", { position: "top-center" });
    } catch {
      toast.error("Não foi possível salvar", { position: "top-center" });
    } finally {
      setBusy(false);
    }
  }

  const setHeroImage = (index: number, value: string) =>
    setS((current) => ({ ...current, heroImages: current.heroImages.map((u, i) => (i === index ? value : u)) }));

  return (
    <form className="space-y-5" onSubmit={submit}>
      <div className="flex items-center justify-between"><h1 className="text-4xl">Configurações da loja</h1>
        <Button type="button" variant="outline" onClick={async () => { await logout(); router.invalidate(); }}>Sair</Button></div>
      <p className="text-sm text-muted-foreground">Produtos, cores, preços e estoque são cadastrados no painel da Shopify.</p>

      <section className="space-y-3 border p-4">
        <h2 className="text-2xl">Identidade</h2>
        <label className="block space-y-1 text-sm"><span>Logo (endereço HTTPS da imagem)</span>
          <input value={s.logoUrl} onChange={(e) => setS({ ...s, logoUrl: e.target.value })} placeholder="https://…" className="w-full border bg-background px-3 py-2" />
        </label>
        {s.logoUrl.trim() && <img src={s.logoUrl.trim()} alt="Prévia do logo" className="max-h-20 w-auto object-contain" />}
      </section>

      <section className="space-y-3 border p-4">
        <h2 className="text-2xl">Página inicial</h2>
        <div className="space-y-2">
          <span className="block text-sm">Fotos de destaque (até 8, endereços HTTPS)</span>
          {s.heroImages.map((url, i) => (
            <div key={i} className="flex items-center gap-2">
              <input value={url} onChange={(e) => setHeroImage(i, e.target.value)} placeholder="https://…" className="w-full border bg-background px-3 py-2 text-sm" />
              <Button type="button" variant="outline" size="icon" aria-label={`Remover foto ${i + 1}`} onClick={() => setS({ ...s, heroImages: s.heroImages.filter((_, idx) => idx !== i) })}><X /></Button>
            </div>
          ))}
          {s.heroImages.length < 8 && <Button type="button" variant="outline" size="sm" onClick={() => setS({ ...s, heroImages: [...s.heroImages, ""] })}>Adicionar foto</Button>}
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.heroAnimated} onChange={(e) => setS({ ...s, heroAnimated: e.target.checked })} />Exibir as fotos em carrossel automático</label>
        <label className="block space-y-1 text-sm"><span>Tempo de cada foto (segundos, 3 a 15)</span>
          <input type="number" min={3} max={15} value={s.heroInterval} onChange={(e) => setS({ ...s, heroInterval: Number(e.target.value) })} className="w-28 border bg-background px-3 py-2" />
        </label>
      </section>

      {fields.map(([k, label, long]) => (
        <label key={k} className="block space-y-1 text-sm"><span>{label}</span>
          {long ? <textarea value={String(s[k])} onChange={(e) => setS({ ...s, [k]: e.target.value })} className="w-full border bg-background px-3 py-2" rows={3} />
            : <input value={String(s[k])} onChange={(e) => setS({ ...s, [k]: e.target.value })} className="w-full border bg-background px-3 py-2" />}
        </label>
      ))}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.pixEnabled} onChange={(e) => setS({ ...s, pixEnabled: e.target.checked })} />Mostrar pagamento por Pix</label>
      <Button type="submit" disabled={busy}>{busy ? "Salvando…" : "Salvar"}</Button>
    </form>
  );
}
