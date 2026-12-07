import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ArrowLeft, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  emptyProduct,
  emptyVariant,
  editorFromProduct,
  productEditorSchema,
  type ProductEditorData,
} from "@/lib/admin-products";
import {
  getAdminProduct,
  listAdminProducts,
  saveAdminProduct,
} from "@/lib/admin-products.functions";
export function ProductEditor({ id }: { id?: string }) {
  const list = useServerFn(listAdminProducts);
  const get = useServerFn(getAdminProduct);
  const connection = useQuery({
    queryKey: ["admin-products", "connection"],
    queryFn: () => list({ data: { excluded: false, search: "", cursor: null } }),
  });
  const product = useQuery({
    queryKey: ["admin-product", id],
    queryFn: () => {
      if (!id) throw new Error("Produto não informado.");
      return get({ data: { id } });
    },
    enabled: !!id && connection.data?.configured === true,
  });
  if (connection.isPending || (id && product.isPending && connection.data?.configured))
    return <p className="py-12 text-muted-foreground">Carregando produto…</p>;
  if (connection.isError || product.isError)
    return (
      <p role="alert" className="text-destructive">
        Não foi possível carregar o produto. Tente novamente.
      </p>
    );
  return (
    <EditorForm
      key={id ?? "new"}
      initial={product.data ? editorFromProduct(product.data) : emptyProduct()}
      configured={connection.data?.configured === true}
    />
  );
}
function EditorForm({ initial, configured }: { initial: ProductEditorData; configured: boolean }) {
  const [p, setP] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = useServerFn(saveAdminProduct);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const field = (key: "title" | "category" | "brand", label: string) => (
    <label className="block space-y-1 text-sm">
      <span>{label}</span>
      <input
        required={key !== "brand"}
        value={p[key]}
        onChange={(e) => setP({ ...p, [key]: e.target.value })}
        className="w-full border bg-background px-3 py-2"
      />
    </label>
  );
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = productEditorSchema.safeParse(p);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Confira os dados.");
      return;
    }
    if (!configured) {
      setError("Não foi possível acessar o catálogo. Tente novamente.");
      return;
    }
    setBusy(true);
    try {
      const result = await save({ data: parsed.data });
      await qc.invalidateQueries({ queryKey: ["admin-products"] });
      await qc.invalidateQueries({ queryKey: ["admin-product"] });
      await qc.invalidateQueries({ queryKey: ["products"] });
      await qc.invalidateQueries({ queryKey: ["product"] });
      if (result.warning) toast.warning(result.warning);
      else toast.success("Produto salvo");
      await navigate({ to: "/admin/produtos" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">{p.id ? "Editar produto" : "Adicionar produto"}</h1>
        <Button asChild variant="outline">
          <Link to="/admin/produtos">
            <ArrowLeft />
            Produtos
          </Link>
        </Button>
      </div>
      <section className="space-y-5 border-b pb-7">
        <h2 className="text-2xl">Informações do produto</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          {field("title", "Nome do produto")}
          {field("category", "Categoria")}
          {field("brand", "Marca")}
          <label className="block space-y-1 text-sm">
            <span>Status</span>
            <select
              value={p.status}
              onChange={(e) =>
                setP({ ...p, status: e.target.value === "ACTIVE" ? "ACTIVE" : "DRAFT" })
              }
              className="w-full border bg-background px-3 py-2"
            >
              <option value="DRAFT">Inativo / rascunho</option>
              <option value="ACTIVE">Ativo na vitrine</option>
            </select>
          </label>
        </div>
        <label className="block space-y-1 text-sm">
          <span>Descrição completa</span>
          <textarea
            rows={4}
            value={p.description}
            onChange={(e) => setP({ ...p, description: e.target.value })}
            className="w-full border bg-background px-3 py-2"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Características: material, medidas, peso e acabamento</span>
          <textarea
            rows={4}
            value={p.characteristics}
            onChange={(e) => setP({ ...p, characteristics: e.target.value })}
            className="w-full border bg-background px-3 py-2"
          />
        </label>
      </section>
      <section className="space-y-4 border-b pb-7">
        <h2 className="text-2xl">Fotos do produto</h2>
        {p.images.map((url, i) => (
          <div key={i} className="flex items-center gap-2">
            {url && (
              <img
                src={url}
                alt={`Foto ${i + 1}`}
                className="size-14 shrink-0 border object-cover"
              />
            )}
            <input
              aria-label={`Endereço da foto ${i + 1}`}
              value={url}
              onChange={(e) =>
                setP({ ...p, images: p.images.map((v, n) => (n === i ? e.target.value : v)) })
              }
              placeholder="https://…"
              className="min-w-0 flex-1 border bg-background px-3 py-2"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Remover foto ${i + 1}`}
              onClick={() => setP({ ...p, images: p.images.filter((_, n) => n !== i) })}
            >
              <X />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() => setP({ ...p, images: [...p.images, ""] })}
        >
          <Plus />
          Adicionar foto
        </Button>
      </section>
      <section className="space-y-5">
        <h2 className="text-2xl">Cores, tamanhos e modelos</h2>
        {p.variants.map((v, i) => (
          <div key={i} className="space-y-4 rounded border bg-card p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl">Variação {i + 1}</h3>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remover variação ${i + 1}`}
                disabled={p.variants.length === 1}
                onClick={() => setP({ ...p, variants: p.variants.filter((_, n) => n !== i) })}
              >
                <X />
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {(
                [
                  ["color", "Cor"],
                  ["size", "Tamanho"],
                  ["model", "Modelo"],
                  ["price", "Preço de venda (R$)"],
                  ["compareAtPrice", "Preço original (R$)"],
                  ["sku", "Código / SKU"],
                  ["stock", "Quantidade em estoque"],
                  ["image", "Foto da cor (HTTPS)"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="block space-y-1 text-sm">
                  <span>{label}</span>
                  <input
                    type={key === "price" || key === "compareAtPrice" || key === "stock" ? "number" : "text"}
                    min={key === "price" ? "0.01" : "0"}
                    step={key === "stock" ? "1" : "0.01"}
                    required={key === "color" || key === "price"}
                    value={v[key]}
                    onChange={(e) =>
                      setP({
                        ...p,
                        variants: p.variants.map((item, n) =>
                          n === i
                            ? {
                                ...item,
                                [key]:
                                  key === "price" || key === "compareAtPrice" || key === "stock"
                                    ? Number(e.target.value)
                                    : e.target.value,
                              }
                            : item,
                        ),
                      })
                    }
                    className="w-full border bg-background px-3 py-2"
                  />
                </label>
              ))}
            </div>
            {v.image && (
              <img
                src={v.image}
                alt={`Prévia ${v.color}`}
                className="h-28 max-w-full object-contain"
              />
            )}
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          disabled={p.variants.length >= 100}
          onClick={() => setP({ ...p, variants: [...p.variants, emptyVariant()] })}
        >
          <Plus />
          Adicionar variação
        </Button>
      </section>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3 border-t pt-5">
        <Button type="submit" disabled={busy || !configured}>
          <Save />
          {busy ? "Salvando…" : p.id ? "Salvar alterações" : "Salvar produto"}
        </Button>
        <Button asChild variant="outline">
          <Link to="/admin/produtos">Cancelar</Link>
        </Button>
      </div>
    </form>
  );
}
