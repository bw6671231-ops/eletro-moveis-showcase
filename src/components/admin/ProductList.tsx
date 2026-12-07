import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { listAdminProducts, changeProductStatus } from "@/lib/admin-products.functions";
import type { AdminProduct } from "@/lib/admin-products";
export function ProductList({ excluded = false }: { excluded?: boolean }) {
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<string | null>>([]);
  const [target, setTarget] = useState<AdminProduct | null>(null);
  const [busy, setBusy] = useState(false);
  const list = useServerFn(listAdminProducts);
  const change = useServerFn(changeProductStatus);
  const qc = useQueryClient();
  const result = useQuery({
    queryKey: ["admin-products", excluded, search, cursor],
    queryFn: () => list({ data: { excluded, search, cursor } }),
  });
  async function confirm() {
    if (!target) return;
    setBusy(true);
    try {
      await change({ data: { id: target.id, action: excluded ? "restore" : "exclude" } });
      setTarget(null);
      await qc.invalidateQueries({ queryKey: ["admin-products"] });
      await qc.invalidateQueries({ queryKey: ["products"] });
      await qc.invalidateQueries({ queryKey: ["product"] });
      toast.success(
        excluded ? "Produto restaurado como rascunho" : "Produto movido para Excluídos",
      );
    } catch {
      toast.error("Não foi possível alterar o produto.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">{excluded ? "Excluídos" : "Produtos"}</h1>
        {!excluded && (
          <Button asChild>
            <Link to="/admin/adicionar">
              <Plus />
              Adicionar produto
            </Link>
          </Button>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(term);
          setCursor(null);
          setHistory([]);
        }}
        className="flex max-w-lg gap-2"
      >
        <input
          aria-label="Buscar produtos no painel"
          placeholder="Buscar pelo nome do produto"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          className="min-w-0 flex-1 border bg-background px-3 py-2 text-sm"
        />
        <Button variant="outline" type="submit" size="icon" aria-label="Buscar">
          <Search />
        </Button>
      </form>
      {result.isPending ? (
        <p className="py-12 text-muted-foreground">Carregando produtos…</p>
      ) : result.isError ? (
        <div role="alert">
          <p className="text-destructive">Não foi possível carregar os produtos.</p>
          <Button variant="outline" className="mt-3" onClick={() => result.refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : !result.data.products.length ? (
        <div className="grid justify-items-center gap-3 border-y py-16 text-center">
          <Package className="size-10 text-muted-foreground" />
          <h2 className="text-2xl">
            {!result.data.configured
              ? "Catálogo aguardando conexão"
              : excluded
                ? "Nenhum produto excluído"
                : "Nenhum produto encontrado"}
          </h2>
          {!excluded && (
            <Button asChild variant="outline">
              <Link to="/admin/adicionar">
                <Plus />
                Adicionar produto
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="divide-y border-y">
          {result.data.products.map((p) => (
            <article key={p.id} className="flex flex-wrap items-center gap-4 py-4">
              {p.images.nodes[0] ? (
                <img
                  src={p.images.nodes[0].url}
                  alt={p.title}
                  className="size-16 rounded border object-cover"
                />
              ) : (
                <div className="grid size-16 place-items-center bg-muted">
                  <Package />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="break-words text-xl">{p.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {p.productType} ·{" "}
                  {p.status === "ACTIVE"
                    ? "Ativo"
                    : p.status === "ARCHIVED"
                      ? "Excluído"
                      : "Rascunho"}{" "}
                  · {p.variants.nodes.length} variações · {p.variants.nodes.reduce((sum, v) => sum + (v.stock ?? 0), 0)} em estoque
                </p>
              </div>
              <div className="flex gap-2">
                {!excluded && (
                  <Button
                    asChild
                    variant="outline"
                    size="icon"
                    title="Editar produto"
                    aria-label={`Editar ${p.title}`}
                  >
                    <Link to="/admin/editar/$id" params={{ id: p.id }}>
                      <Pencil />
                    </Link>
                  </Button>
                )}
                <Button
                  variant={excluded ? "outline" : "destructive"}
                  size="icon"
                  title={excluded ? "Restaurar" : "Excluir"}
                  aria-label={`${excluded ? "Restaurar" : "Excluir"} ${p.title}`}
                  onClick={() => setTarget(p)}
                >
                  {excluded ? <RotateCcw /> : <Trash2 />}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Página anterior"
          disabled={!history.length}
          onClick={() => {
            const previous = history.at(-1);
            setCursor(previous ?? null);
            setHistory(history.slice(0, -1));
          }}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label="Próxima página"
          disabled={!result.data?.hasNextPage}
          onClick={() => {
            setHistory([...history, cursor]);
            setCursor(result.data?.endCursor ?? null);
          }}
        >
          <ChevronRight />
        </Button>
      </div>
      <Dialog
        open={!!target}
        onOpenChange={(open) => {
          if (!open && !busy) setTarget(null);
        }}
      >
        <DialogContent className="max-w-[min(440px,calc(100vw-32px))]">
          <DialogTitle>{excluded ? "Restaurar produto?" : "Mover para Excluídos?"}</DialogTitle>
          <p className="break-words text-sm">{target?.title}</p>
          <DialogDescription>
            {excluded
              ? "O produto voltará como rascunho. Você poderá editá-lo antes de ativar na vitrine."
              : "O produto sairá da vitrine e ficará guardado na área Excluídos, onde poderá ser restaurado."}
          </DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={busy} onClick={() => setTarget(null)}>
              Cancelar
            </Button>
            <Button
              variant={excluded ? "default" : "destructive"}
              disabled={busy}
              onClick={confirm}
            >
              {busy ? "Aguarde…" : excluded ? "Restaurar" : "Excluir produto"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
