import { z } from "zod";

const text = z.string().trim().max(2000);
export const imageUrl = z.string().trim().max(2048).refine((v) => {
  if (!v) return true;
  try { return new URL(v).protocol === "https:"; } catch { return false; }
}, "Use um endereço de imagem HTTPS válido.");
export const siteSettingsSchema = z.object({
  storeName: text.min(1), heroTitle: text.min(1), heroText: text, about: text, promoTitle: text, promoText: text,
  phone: text, whatsapp: text, address: text, hours: text,
  instagram: imageUrl, facebook: imageUrl,
  pixEnabled: z.boolean(), pixKey: text, pixKeyType: text, pixBeneficiary: text, pixBank: text, pixInstructions: text,
  logoUrl: imageUrl.default(""), heroImages: z.array(imageUrl.refine((v) => !!v)).max(8).default([]),
  heroAnimated: z.boolean().default(false), heroInterval: z.number().int().min(3).max(15).default(6),
});
export type SiteSettings = z.infer<typeof siteSettingsSchema>;

export function validCPF(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) return false;
  for (const length of [9, 10]) {
    const sum = [...digits.slice(0, length)].reduce((total, n, i) => total + Number(n) * (length + 1 - i), 0);
    const check = (sum * 10) % 11;
    if (Number(digits[length]) !== (check === 10 ? 0 : check)) return false;
  }
  return true;
}

export const customerSchema = z.object({
  name: z.string().trim().min(3, "Informe seu nome completo.").max(120).refine((v) => v.split(/\s+/).length > 1, "Informe nome e sobrenome."),
  cpf: z.string().max(18).refine(validCPF, "CPF inválido.").transform((v) => v.replace(/\D/g, "")),
  phone: z.string().max(20).transform((v) => v.replace(/\D/g, "")).refine((v) => /^\d{10,11}$/.test(v), "Informe o WhatsApp com DDD."),
  street: z.string().trim().min(2, "Informe a rua.").max(160),
  number: z.string().trim().min(1, "Informe o número ou S/N.").max(20),
  district: z.string().trim().min(2, "Informe o bairro.").max(100),
  city: z.string().trim().min(2, "Informe a cidade.").max(100),
  state: z.string().trim().toUpperCase().refine((v) => ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"].includes(v), "UF inválida."),
  zip: z.string().max(10).transform((v) => v.replace(/\D/g, "")).refine((v) => /^\d{8}$/.test(v), "CEP inválido."),
  complement: z.string().trim().max(160),
  consent: z.literal(true, { errorMap: () => ({ message: "Autorize o uso dos dados para entrega e atendimento." }) }),
});
export type CustomerDetails = z.infer<typeof customerSchema>;