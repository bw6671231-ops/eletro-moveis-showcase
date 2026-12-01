import { useEffect, useState } from "react";
import { Loader2, Minus, Plus, ShoppingBag, Trash2, ExternalLink } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCartStore } from "@/stores/cartStore";
import { formatBRL } from "@/lib/shopify";
import { settingsQuery, whatsappLink } from "@/lib/site-settings";
import { CustomerForm } from "@/components/store/CustomerForm";

export function CartDrawer() {
  const [open, setOpen] = useState(false);
  const { items, isLoading, isSyncing, updateQuantity, removeItem, getCheckoutUrl, syncCart, customer } = useCartStore();
  const { data: settings } = useQuery(settingsQuery);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  const total = items.reduce((s, i) => s + Number(i.price.amount) * i.quantity, 0);
  useEffect(() => { if (open) syncCart(); }, [open, syncCart]);
  const summary = [
    "Olá! Quero finalizar este pedido:",
    ...items.map((i) => `• ${i.quantity}x ${i.product.node.title} (${i.variantTitle}) — ${formatBRL(Number(i.price.amount) * i.quantity)}`),
    `Total: ${formatBRL(total)}`,
    ...(customer
      ? [
          `Cliente: ${customer.name}`,
          `CPF: ${customer.cpf}`,
          `WhatsApp: ${customer.phone}`,
          `Entrega: ${customer.street}, ${customer.number}${customer.complement ? ` — ${customer.complement}` : ""}, ${customer.district}, ${customer.city}/${customer.state} · CEP ${customer.zip}`,
        ]
      : []),
  ].join("\n");
  const wa = settings ? whatsappLink(settings.whatsapp, summary) : null;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Abrir carrinho">
          <ShoppingBag className="size-5" />
          {count > 0 && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-gold text-[10px] font-bold text-foreground">{count}</span>}
        </Button>
      </SheetTrigger>
      <SheetContent className="flex h-full w-full flex-col bg-background sm:max-w-lg">
        <SheetHeader><SheetTitle className="font-display text-3xl">Seu carrinho</SheetTitle><SheetDescription>{count ? `${count} item(ns) selecionado(s)` : "Seu carrinho está vazio"}</SheetDescription></SheetHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4">
          {items.map((item) => (
            <div key={item.variantId} className="flex gap-4 border-b pb-4">
              <div className="size-20 shrink-0 overflow-hidden bg-muted">{item.product.node.images.edges[0] && <img src={item.product.node.images.edges[0].node.url} alt={item.product.node.title} className="size-full object-cover" />}</div>
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{item.product.node.title}</p><p className="text-sm text-muted-foreground">{item.selectedOptions.map((o) => o.value).join(" • ")}</p><p className="mt-1 font-semibold">{formatBRL(item.price.amount)}</p></div>
              <div className="flex flex-col items-end gap-2">
                <Button variant="ghost" size="icon" onClick={() => removeItem(item.variantId)} aria-label="Remover"><Trash2 /></Button>
                <div className="flex items-center gap-1"><Button variant="outline" size="icon" className="size-7" onClick={() => updateQuantity(item.variantId, item.quantity - 1)} aria-label="Diminuir"><Minus /></Button><span className="w-7 text-center text-sm">{item.quantity}</span><Button variant="outline" size="icon" className="size-7" onClick={() => updateQuantity(item.variantId, item.quantity + 1)} aria-label="Aumentar"><Plus /></Button></div>
              </div>
            </div>
          ))}
          {items.length > 0 && <CustomerForm />}
        </div>
        {items.length > 0 && (
          <div className="space-y-3 border-t p-4">
            <div className="flex justify-between text-lg font-semibold"><span>Total</span><span>{formatBRL(total)}</span></div>
            {!customer && <p className="text-xs text-muted-foreground">Preencha seus dados de entrega acima para que possamos emitir a ficha do pedido.</p>}
            <Button variant="hero" size="lg" className="w-full" disabled={isLoading || isSyncing} onClick={() => { const url = getCheckoutUrl(); if (url) { window.open(url, "_blank"); setOpen(false); } }}>
              {isLoading || isSyncing ? <Loader2 className="animate-spin" /> : <><ExternalLink /> Finalizar compra</>}
            </Button>
            {wa && <Button variant="outline" size="lg" className="w-full" asChild><a href={wa} target="_blank" rel="noreferrer">Enviar resumo pelo WhatsApp</a></Button>}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
