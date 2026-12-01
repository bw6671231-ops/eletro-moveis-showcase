import { createServerFn } from "@tanstack/react-start";
import { useSession } from "@tanstack/react-start/server";
import { createHash, timingSafeEqual } from "node:crypto";
import type { SiteSettings } from "./site-settings";

type AdminSession = { admin?: boolean };
const config = () => ({
  password: process.env["SESSION_SECRET"]!,
  name: "eletro-admin",
  maxAge: 60 * 60 * 12,
  cookie: { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" },
});

function matches(input: string, expected: string) {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

async function requireAdmin() {
  const s = await useSession<AdminSession>(config());
  if (!s.data.admin) throw new Error("Não autorizado");
}

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => ({ password: String(d.password ?? "").slice(0, 200) }))
  .handler(async ({ data }) => {
    const expected = process.env["ADMIN_PASSWORD"];
    if (!expected || !matches(data.password, expected)) return { ok: false as const };
    const s = await useSession<AdminSession>(config());
    await s.update({ admin: true });
    return { ok: true as const };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const s = await useSession<AdminSession>(config());
  await s.clear();
  return { ok: true as const };
});

export const adminStatus = createServerFn({ method: "GET" }).handler(async () => {
  const s = await useSession<AdminSession>(config());
  return { admin: !!s.data.admin };
});

export const getAdminSettings = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("store_settings").select("published").eq("id", "main").maybeSingle();
  return (data?.published ?? {}) as Partial<SiteSettings>;
});

export const saveAdminSettings = createServerFn({ method: "POST" })
  .inputValidator((d: Partial<SiteSettings>) => d)
  .handler(async ({ data }) => {
    await requireAdmin();
    const clean: Record<string, string | number | boolean | string[]> = {};
    for (const [k, v] of Object.entries(data)) {
      if (typeof v === "boolean" || typeof v === "number") clean[k] = v;
      else if (typeof v === "string") clean[k] = v.slice(0, 2000);
      else if (Array.isArray(v)) clean[k] = v.filter((x): x is string => typeof x === "string").slice(0, 8).map((x) => x.slice(0, 2048));
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("store_settings").upsert({ id: "main", published: clean, draft: clean, updated_at: new Date().toISOString() });
    if (error) throw new Error("Não foi possível salvar");
    return { ok: true as const };
  });
