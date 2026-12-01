import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle, Search } from "lucide-react";
import { useState, type ReactNode } from "react";
import { CartDrawer } from "./CartDrawer";
import { settingsQuery, defaultSettings, whatsappLink } from "@/lib/site-settings";
import { useCartSync } from "@/hooks/useCartSync";

export function StoreLayout({ children }: { children: ReactNode }) {
  useCartSync();
  const { data } = useQuery(settingsQuery);
  const s = data ?? defaultSettings;
  const [term, setTerm] = useState("");
  const navigate = useNavigate();
  const wa = whatsappLink(s.whatsapp, "Olá! Gostaria de informações sobre os produtos.");
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-5 py-4">
          <Link to="/" className="shrink-0">{s.logoUrl
            ? <img src={s.logoUrl} alt={s.storeName} className="h-10 w-auto object-contain md:h-12" />
            : <><span className="block font-display text-2xl font-semibold leading-none">Eletrô Móveis</span><span className="eyebrow">Multimarcas</span></>}</Link>
          <nav className="hidden gap-6 text-sm md:flex"><Link to="/produtos" search={{ q: undefined }} className="hover:text-walnut">Produtos</Link><Link to="/sobre" className="hover:text-walnut">A loja</Link></nav>
          <form className="ml-auto hidden max-w-sm flex-1 items-center gap-2 border-b border-foreground/30 sm:flex" onSubmit={(e) => { e.preventDefault(); navigate({ to: "/produtos", search: { q: term || undefined } }); }}>
            <Search className="size-4 text-muted-foreground" /><input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Buscar sofás, camas, geladeiras…" className="w-full bg-transparent py-2 text-sm outline-none" aria-label="Buscar produtos" />
          </form>
          <CartDrawer />
        </div>
      </header>
      <main>{children}</main>
      <footer className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-3">
          <div><p className="font-display text-3xl">{s.storeName}</p><p className="mt-3 max-w-sm text-sm opacity-75">{s.about}</p></div>
          <div className="space-y-2 text-sm"><p className="eyebrow">Atendimento</p><p>{s.address}</p>{s.phone && <p>{s.phone}</p>}{s.hours && <p>{s.hours}</p>}</div>
          <div className="space-y-2 text-sm"><p className="eyebrow">Redes</p>{s.instagram && <a className="block" href={s.instagram} target="_blank" rel="noreferrer">Instagram</a>}{s.facebook && <a className="block" href={s.facebook} target="_blank" rel="noreferrer">Facebook</a>}</div>
        </div>
      </footer>
      {wa && <a href={wa} target="_blank" rel="noreferrer" aria-label="Falar pelo WhatsApp" className="fixed bottom-5 right-5 z-50 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground soft-shadow"><MessageCircle /></a>}
    </div>
  );
}