import { supabase } from "@/integrations/supabase/client";

export interface SiteSettings {
  storeName: string; heroTitle: string; heroText: string; about: string; promoTitle: string; promoText: string;
  phone: string; whatsapp: string; address: string; hours: string; instagram: string; facebook: string;
  pixEnabled: boolean; pixKey: string; pixKeyType: string; pixBeneficiary: string; pixBank: string; pixInstructions: string;
}

export const defaultSettings: SiteSettings = {
  storeName: "Eletrô Móveis Multimarcas",
  heroTitle: "Casa bonita começa com escolhas que duram.",
  heroText: "Móveis e eletrodomésticos selecionados para viver melhor em Várzea e em todo o Rio Grande do Norte.",
  about: "Uma loja de Várzea dedicada a móveis, colchões e eletrodomésticos com atendimento próximo e marcas confiáveis.",
  promoTitle: "Ambientes completos, do jeito da sua casa",
  promoText: "Fale com nossa equipe para combinar peças, medidas e acabamentos.",
  phone: "", whatsapp: "", address: "Várzea, Rio Grande do Norte", hours: "", instagram: "", facebook: "",
  pixEnabled: false, pixKey: "", pixKeyType: "CPF/CNPJ", pixBeneficiary: "", pixBank: "", pixInstructions: "Após o pagamento, envie o comprovante pelo WhatsApp para confirmação manual.",
};

export const settingsQuery = {
  queryKey: ["site-settings"],
  queryFn: async (): Promise<SiteSettings> => {
    const { data, error } = await supabase.from("store_settings").select("published").eq("id", "main").maybeSingle();
    if (error) throw error;
    return { ...defaultSettings, ...((data?.published as Partial<SiteSettings>) ?? {}) };
  },
};

export function whatsappLink(number: string, text: string) {
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits.startsWith("55") ? digits : `55${digits}`}?text=${encodeURIComponent(text)}`;
}