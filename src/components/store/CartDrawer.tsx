import { useEffect, useState } from "react";
import { Loader2, Minus, Plus, ShoppingBag, Trash2, CheckCircle2, Send } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { prepareOrder, submitOrder } from "@/lib/orders.functions";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCartStore } from "@/stores/cartStore";
import { formatBRL } from "@/lib/store-catalog";
import { settingsQuery, whatsappLink } from "@/lib/site-settings";
import { CustomerForm } from "@/components/store/CustomerForm";

export function CartDrawer() {
  const [open, setOpen] = useState(false);
  const { items, isLoading, isSyncing, updateQuantity, removeItem, syncCart, customer, ensureRequestId, clearCart } = useCartStore();
  const prepare = useServerFn(prepareOrder);
  const sendOrder = useServerFn(submitOrder);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{ number: number; total: number } | null>(null);
  const { data: settings } = useQuery(settingsQuery);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  const total = items.reduce((s, i) => s + Number(i.price.amount) * i.quantity, 0);
  useEffect(() => { if (open) void syncCart().catch(() => setError("Não foi possível atualizar o carrinho. Tente novamente.")); }, [open, syncCart]);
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
    <Sheet open={open} onOpenChange={(value) => { if (!submitting) { setOpen(value); if (!value) { setReceipt(null); setError(""); } } }}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Abrir carrinho">
          <ShoppingBag className="size-5" />
          {count > 0 && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-gold text-[10px] font-bold text-foreground">{count}</span>}
        </Button>
      </SheetTrigger>
      <SheetContent className="flex h-full w-full flex-col bg-background sm:max-w-lg">
        <SheetHeader><SheetTitle className="font-display text-3xl">Seu carrinho</SheetTitle><SheetDescription>{receipt ? "Pedido enviado à loja" : count ? `${count} item(ns) selecionado(s)` : "Seu carrinho está vazio"}</SheetDescription></SheetHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4">
          {receipt && <div role="status" className="space-y-3 border-b py-6"><CheckCircle2 className="size-8 text-primary" /><h2 className="text-2xl">Pedido #{receipt.number} recebido</h2><p>Total dos produtos: {formatBRL(receipt.total)}</p><p className="text-sm text-muted-foreground">A loja recebeu sua ficha completa. Pagamento, entrega e eventual frete serão confirmados com você.</p></div>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {items.map((item) => (
            <div key={item.variantId} className="flex gap-4 border-b pb-4">
              <div className="size-20 shrink-0 overflow-hidden bg-muted">{item.product.node.images.edges[0] && <img src={item.product.node.images.edges[0].node.url} alt={item.product.node.title} className="size-full object-cover" />}</div>
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{item.product.node.title}</p><p className="text-sm text-muted-foreground">{item.selectedOptions.map((o) => o.value).join(" • ")}</p><p className="mt-1 font-semibold">{formatBRL(item.price.amount)}</p></div>
              <div className="flex flex-col items-end gap-2">
                <Button variant="ghost" size="icon" disabled={submitting} onClick={() => removeItem(item.variantId)} aria-label="Remover"><Trash2 /></Button>
                <div className="flex items-center gap-1"><Button variant="outline" size="icon" className="size-7" disabled={submitting} onClick={() => updateQuantity(item.variantId, item.quantity - 1)} aria-label="Diminuir"><Minus /></Button><span className="w-7 text-center text-sm">{item.quantity}</span><Button variant="outline" size="icon" className="size-7" disabled={submitting} onClick={() => updateQuantity(item.variantId, item.quantity + 1)} aria-label="Aumentar"><Plus /></Button></div>
              </div>
            </div>
          ))}
          {items.length > 0 && <CustomerForm />}
        </div>
        {items.length > 0 && (
          <div className="space-y-3 border-t p-4">
            <div className="flex justify-between text-lg font-semibold"><span>Total</span><span>{formatBRL(total)}</span></div>
            {!customer && <p className="text-xs text-muted-foreground">Preencha seus dados de entrega acima para que possamos emitir a ficha do pedido.</p>}
            <Button variant="hero" size="lg" className="w-full" disabled={!customer || isLoading || isSyncing || submitting} onClick={async () => {
              if (!customer || !items.length || submitting) return;
              setSubmitting(true);
              setError("");
              try {
                await prepare();
                const result = await sendOrder({ data: { requestId: ensureRequestId(), customer, lines: items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })) } });
                setReceipt(result);
                clearCart();
              } catch (cause) {
                setError(cause instanceof Error ? cause.message : "Não foi possível enviar o pedido. Tente novamente.");
              } finally {
                setSubmitting(false);
              }
            }}>
              {submitting ? <><Loader2 className="animate-spin" /> Enviando pedido…</> : <><Send /> Enviar pedido à loja</>}
            </Button>
            {wa && <Button variant="outline" size="lg" className="w-full" asChild><a href={wa} target="_blank" rel="noreferrer">Enviar resumo pelo WhatsApp</a></Button>}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
