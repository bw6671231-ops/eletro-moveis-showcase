import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ClipboardList, RefreshCw, Search, ChevronLeft, ChevronRight, Eye, Copy, Printer, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { listAdminOrders, updateAdminOrder } from "@/lib/admin-orders.functions";
import { orderCustomer, orderMoney, orderSheet, orderStatus, type AdminOrder } from "@/lib/admin-orders";

type Filter = "all" | "pending" | "paid" | "unfulfilled" | "cancelled";
export function OrderList() {
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<Filter>("all");
  const [cursor, setCursor] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<string | null>>([]);
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const list = useServerFn(listAdminOrders);
  const result = useQuery({ queryKey: ["admin-orders", search, status, cursor], queryFn: () => list({ data: { search, status, cursor } }), refetchInterval: 60000 });
  const resetPage = () => { setCursor(null); setHistory([]); };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">Pedidos</h1>
        <Button variant="outline" disabled={result.isFetching} onClick={() => result.refetch()}><RefreshCw className={result.isFetching ? "animate-spin" : ""} />Atualizar</Button>
      </div>
      <div className="flex flex-wrap gap-3">
        <form className="flex min-w-0 flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); setSearch(term); resetPage(); }}>
          <input aria-label="Buscar pedidos" placeholder="Número do pedido ou nome do cliente" value={term} onChange={(e) => setTerm(e.target.value)} className="min-w-0 flex-1 border bg-background px-3 py-2 text-sm" />
          <Button type="submit" variant="outline" size="icon" aria-label="Buscar"><Search /></Button>
        </form>
        <select aria-label="Filtrar pedidos" value={status} onChange={(e) => { const value = e.target.value; if (value === "all" || value === "pending" || value === "paid" || value === "unfulfilled" || value === "cancelled") setStatus(value); resetPage(); }} className="max-w-full border bg-background px-3 py-2 text-sm">
          <option value="all">Todos os pedidos</option><option value="pending">Pagamento pendente</option><option value="paid">Pagos</option><option value="unfulfilled">Não enviados</option><option value="cancelled">Cancelados</option>
        </select>
      </div>
      {result.isPending ? <p className="py-12 text-muted-foreground">Carregando pedidos…</p> : result.isError ? (
        <div role="alert" className="space-y-3 border-y py-8"><p className="text-destructive">{result.error instanceof Error ? result.error.message : "Não foi possível carregar os pedidos."}</p><Button variant="outline" onClick={() => result.refetch()}>Tentar novamente</Button></div>
      ) : !result.data.orders.length ? (
        <div className="grid justify-items-center gap-3 border-y py-16 text-center"><ClipboardList className="size-10 text-muted-foreground" /><h2 className="text-2xl">{"Nenhum pedido encontrado"}</h2></div>
      ) : (
        <div className="divide-y border-y">
          {result.data.orders.map((order) => <article key={order.id} className="flex flex-wrap items-center gap-4 py-5">
            <div className="min-w-0 flex-1"><h2 className="break-words text-2xl">{order.name} <span className="font-sans text-sm">· {orderCustomer(order).name || "Nome não informado"}</span></h2><p className="mt-2 text-sm text-muted-foreground">{new Date(order.createdAt).toLocaleString("pt-BR")} · {orderStatus(order.displayFinancialStatus)} · {order.cancelledAt ? "Cancelado" : orderStatus(order.displayFulfillmentStatus)}</p></div>
            <p className="font-semibold">{orderMoney(order.totalPriceSet)}</p><Button variant="outline" onClick={() => setSelected(order)} aria-label={`Ver ficha do pedido ${order.name}`}><Eye />Ver ficha</Button>
          </article>)}
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="icon" aria-label="Página anterior" disabled={!history.length || result.isFetching} onClick={() => { setCursor(history.at(-1) ?? null); setHistory(history.slice(0, -1)); }}><ChevronLeft /></Button>
        <Button variant="outline" size="icon" aria-label="Próxima página" disabled={!result.data?.hasNextPage || result.isFetching} onClick={() => { setHistory([...history, cursor]); setCursor(result.data?.endCursor ?? null); }}><ChevronRight /></Button>
      </div>
      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        {selected && <OrderDetails order={selected} />}
      </Dialog>
    </div>
  );
}
export function OrderDetails({ order }: { order: AdminOrder }) {
  const c = orderCustomer(order);
  const update = useServerFn(updateAdminOrder);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [action, setAction] = useState<"paid" | "preparing" | "sent" | "cancel" | null>(null);
  const fresh = qc.getQueriesData<{ orders: AdminOrder[] }>({ queryKey: ["admin-orders"] }).flatMap(([,data]) => data?.orders ?? []).find(o => o.id === order.id) ?? order;
  const phone = c.phone.replace(/\D/g, "");
  const whatsapp = phone.length === 10 || phone.length === 11 ? `55${phone}` : phone;
  const fields = { "Nome completo": c.name, CPF: c.cpf, WhatsApp: c.phone, "E-mail": c.email, Rua: c.street, "Número": c.number, Complemento: c.complement, Bairro: c.district, Cidade: c.city, Estado: c.state, CEP: c.zip, "País": c.country };
  return <DialogContent className="order-detail max-h-[90dvh] max-w-[min(760px,calc(100vw-24px))] overflow-y-auto">
    <DialogTitle className="text-3xl">Ficha do pedido {order.name}</DialogTitle>
    <DialogDescription>{new Date(order.createdAt).toLocaleString("pt-BR")} · {orderStatus(fresh.displayFinancialStatus)} · {fresh.cancelledAt ? "Cancelado" : orderStatus(fresh.displayFulfillmentStatus)}</DialogDescription>
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(orderSheet(fresh)); toast.success("Ficha copiada"); } catch { toast.error("Não foi possível copiar a ficha."); } }}><Copy />Copiar ficha</Button>
      <Button variant="outline" onClick={() => window.print()}><Printer />Imprimir</Button>
      {/^\d{12,15}$/.test(whatsapp) && <Button asChild variant="outline"><a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp do cliente</a></Button>}
    </div>
    {!fresh.cancelledAt && <div className="space-y-3 border-t pt-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={busy || fresh.displayFinancialStatus === "PAID"} onClick={() => setAction("paid")}>Confirmar pagamento</Button>
        <Button variant="outline" disabled={busy || fresh.displayFulfillmentStatus === "IN_PROGRESS"} onClick={() => setAction("preparing")}>Em preparação</Button>
        <Button variant="outline" disabled={busy || fresh.displayFulfillmentStatus === "FULFILLED"} onClick={() => setAction("sent")}>Marcar enviado</Button>
        <Button variant="destructive" disabled={busy} onClick={() => setAction("cancel")}>Cancelar pedido</Button>
      </div>
      {action && <div role="alert" className="space-y-3 border-l-4 border-gold bg-muted p-3 text-sm">
        <p>{action === "paid" ? "Você confirma que recebeu o pagamento deste pedido?" : action === "cancel" ? "Cancelar este pedido e devolver os itens ao estoque?" : "Confirmar a mudança na situação da entrega?"}</p>
        <div className="flex gap-2"><Button disabled={busy} onClick={async () => { setBusy(true); try { await update({ data: { id: order.id, action } }); await qc.invalidateQueries({ queryKey: ["admin-orders"] }); await qc.invalidateQueries({ queryKey: ["admin-products"] }); setAction(null); toast.success("Pedido atualizado"); } catch { toast.error("Não foi possível atualizar o pedido."); } finally { setBusy(false); } }}>{busy ? "Aguarde…" : "Confirmar"}</Button><Button variant="outline" disabled={busy} onClick={() => setAction(null)}>Voltar</Button></div>
      </div>}
    </div>}
    <section className="space-y-4 border-t pt-4"><h2 className="text-2xl">Cliente e endereço de entrega</h2><dl className="grid gap-4 sm:grid-cols-2">{Object.entries(fields).map(([key, value]) => <div key={key} className="min-w-0"><dt className="text-xs text-muted-foreground">{key}</dt><dd className="mt-1 break-words text-sm">{value || "Não informado"}</dd></div>)}</dl></section>
    <section className="space-y-4 border-t pt-4"><h2 className="text-2xl">Produtos do pedido</h2><div className="divide-y">{order.lineItems.nodes.map((item) => <div key={item.id} className="flex justify-between gap-4 py-3 text-sm"><div className="min-w-0"><p className="break-words font-semibold">{item.quantity}x {item.title}</p><p className="break-words text-muted-foreground">{item.variantTitle || "Sem variação"} · SKU: {item.sku || "Não informado"}</p></div><p className="shrink-0">{orderMoney(item.discountedTotalSet)}</p></div>)}</div>{order.lineItems.pageInfo.hasNextPage && <p role="status" className="text-sm text-muted-foreground">Este pedido tem mais de 250 itens. Consulte a loja para a lista completa.</p>}</section>
    <dl className="space-y-2 border-t pt-4 text-sm">{[["Subtotal", order.subtotalPriceSet], ["Descontos", order.totalDiscountsSet], ["Frete a combinar", order.totalShippingPriceSet], ["Total", order.totalPriceSet]].map(([label, money]) => typeof label === "string" && typeof money !== "string" && money ? <div key={label} className="flex justify-between gap-3"><dt>{label}</dt><dd className="font-semibold">{orderMoney(money)}</dd></div> : null)}</dl>
    <section className="border-t pt-4"><h2 className="text-2xl">Observações</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm">{order.note || "Não informadas"}</p></section>
    <pre className="order-print-only">{orderSheet(fresh)}</pre>
  </DialogContent>;
}