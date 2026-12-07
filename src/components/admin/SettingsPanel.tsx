import { getRouteApi, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveAdminSettings } from "@/lib/admin.functions";
import { defaultSettings, type SiteSettings } from "@/lib/site-settings";
import { siteSettingsSchema } from "@/lib/store-schemas";
const groups: Record<string, Array<[keyof SiteSettings, string, boolean?]>> = {
  settings: [
    ["storeName", "Nome da loja"],
    ["whatsapp", "WhatsApp (com DDD)"],
    ["phone", "Telefone"],
    ["address", "Endereço"],
    ["hours", "Horário de atendimento"],
    ["instagram", "Link do Instagram"],
    ["facebook", "Link do Facebook"],
  ],
  appearance: [
    ["heroTitle", "Título da página inicial"],
    ["heroText", "Texto da página inicial", true],
    ["about", "Sobre a loja", true],
    ["promoTitle", "Título do destaque"],
    ["promoText", "Texto do destaque", true],
  ],
  payments: [
    ["pixKeyType", "Tipo da chave Pix"],
    ["pixKey", "Chave Pix"],
    ["pixBeneficiary", "Nome do recebedor Pix"],
    ["pixBank", "Banco"],
    ["pixInstructions", "Instruções do Pix", true],
  ],
};
export function SettingsPanel({ section }: { section: "settings" | "appearance" | "payments" }) {
  const { settings } = getRouteApi("/admin").useLoaderData();
  const [s, setS] = useState<SiteSettings>({ ...defaultSettings, ...settings });
  const [busy, setBusy] = useState(false);
  const save = useServerFn(saveAdminSettings);
  const qc = useQueryClient();
  const router = useRouter();
  const title =
    section === "settings"
      ? "Configurações"
      : section === "appearance"
        ? "Personalizar meu site"
        : "Configurações de pagamento";
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = siteSettingsSchema.safeParse({
      ...s,
      heroImages: s.heroImages.map((u) => u.trim()).filter(Boolean),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Confira os dados.");
      return;
    }
    setBusy(true);
    try {
      await save({ data: parsed.data });
      await qc.invalidateQueries({ queryKey: ["site-settings"] });
      await router.invalidate();
      setS(parsed.data);
      toast.success("Alterações salvas");
    } catch {
      toast.error("Não foi possível salvar as alterações.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="max-w-3xl space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <h1 className="text-4xl">{title}</h1>
        <Button type="submit" disabled={busy}>
          <Save />
          {busy ? "Salvando…" : "Salvar alterações"}
        </Button>
      </div>
      {section === "appearance" && (
        <>
          <section className="space-y-3 border-b pb-6">
            <h2 className="text-2xl">Logotipo</h2>
            <label className="block space-y-1 text-sm">
              <span>Logo (endereço HTTPS da imagem)</span>
              <input
                className="w-full border bg-background px-3 py-2"
                value={s.logoUrl}
                onChange={(e) => setS({ ...s, logoUrl: e.target.value })}
              />
            </label>
            {s.logoUrl && (
              <img
                src={s.logoUrl}
                alt="Prévia do logo"
                className="max-h-20 max-w-full object-contain"
              />
            )}
          </section>
          <section className="space-y-4 border-b pb-6">
            <h2 className="text-2xl">Fotos da página inicial</h2>
            {s.heroImages.map((url, i) => (
              <div key={i} className="flex gap-2">
                <input
                  aria-label={`Foto ${i + 1}`}
                  value={url}
                  onChange={(e) =>
                    setS({
                      ...s,
                      heroImages: s.heroImages.map((v, n) => (n === i ? e.target.value : v)),
                    })
                  }
                  className="min-w-0 flex-1 border bg-background px-3 py-2"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Remover foto ${i + 1}`}
                  onClick={() => setS({ ...s, heroImages: s.heroImages.filter((_, n) => n !== i) })}
                >
                  <X />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              disabled={s.heroImages.length >= 8}
              onClick={() => setS({ ...s, heroImages: [...s.heroImages, ""] })}
            >
              <Plus />
              Adicionar foto
            </Button>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={s.heroAnimated}
                onChange={(e) => setS({ ...s, heroAnimated: e.target.checked })}
              />
              Carrossel automático
            </label>
            <label className="block space-y-1 text-sm">
              <span>Tempo de cada foto (3 a 15 segundos)</span>
              <input
                type="number"
                min={3}
                max={15}
                value={s.heroInterval}
                onChange={(e) => setS({ ...s, heroInterval: Number(e.target.value) })}
                className="block w-28 border bg-background px-3 py-2"
              />
            </label>
          </section>
        </>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        {groups[section]?.map(([key, label, long]) => (
          <label key={key} className={`block space-y-1 text-sm ${long ? "sm:col-span-2" : ""}`}>
            <span>{label}</span>
            {long ? (
              <textarea
                rows={4}
                value={String(s[key])}
                onChange={(e) => setS({ ...s, [key]: e.target.value })}
                className="w-full border bg-background px-3 py-2"
              />
            ) : (
              <input
                value={String(s[key])}
                onChange={(e) => setS({ ...s, [key]: e.target.value })}
                className="w-full border bg-background px-3 py-2"
              />
            )}
          </label>
        ))}
      </div>
      {section === "payments" && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={s.pixEnabled}
            onChange={(e) => setS({ ...s, pixEnabled: e.target.checked })}
          />
          Mostrar pagamento por Pix
        </label>
      )}
      <div className="border-t pt-6">
        <Button type="submit" disabled={busy}>
          <Save />
          {busy ? "Salvando…" : "Salvar alterações"}
        </Button>
      </div>
    </form>
  );
}
