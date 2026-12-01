import { useState } from "react";
import { Check, Pencil, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { customerSchema, type CustomerDetails } from "@/lib/store-schemas";
import { useCartStore } from "@/stores/cartStore";

type FormState = {
  name: string;
  cpf: string;
  phone: string;
  street: string;
  number: string;
  district: string;
  city: string;
  state: string;
  zip: string;
  complement: string;
  consent: boolean;
};

const emptyForm: FormState = {
  name: "", cpf: "", phone: "", street: "", number: "", district: "", city: "",
  state: "", zip: "", complement: "", consent: false,
};

export function maskCPF(value: string) {
  const d = value.replace(/\D/g, "").slice(0, 11);
  const a = d.slice(0, 3), b = d.slice(3, 6), c = d.slice(6, 9), e = d.slice(9, 11);
  if (d.length <= 3) return a;
  if (d.length <= 6) return `${a}.${b}`;
  if (d.length <= 9) return `${a}.${b}.${c}`;
  return `${a}.${b}.${c}-${e}`;
}

function maskPhone(value: string) {
  const d = value.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function maskZip(value: string) {
  const d = value.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function CustomerForm() {
  const customer = useCartStore((s) => s.customer);
  const setCustomer = useCartStore((s) => s.setCustomer);
  const [form, setForm] = useState<FormState>(() =>
    customer ? { ...customer, cpf: maskCPF(customer.cpf), phone: maskPhone(customer.phone), zip: maskZip(customer.zip) } : emptyForm,
  );
  const [editing, setEditing] = useState(!customer);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const field = (key: keyof FormState, value: string | boolean) =>
    setForm((current) => ({ ...current, [key]: value }));

  if (customer && !editing) {
    return (
      <div className="border bg-secondary/40 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 text-sm">
            <p className="flex items-center gap-2 font-semibold"><Check className="size-4 text-gold" />Dados de entrega confirmados</p>
            <p className="mt-2 text-muted-foreground">{customer.name}</p>
            <p className="text-muted-foreground">CPF {maskCPF(customer.cpf)} · {maskPhone(customer.phone)}</p>
            <p className="mt-1 text-muted-foreground">
              {customer.street}, {customer.number}{customer.complement ? ` — ${customer.complement}` : ""}
              <br />{customer.district} · {customer.city}/{customer.state} · {maskZip(customer.zip)}
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}><Pencil className="size-3.5" />Editar</Button>
        </div>
      </div>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = customerSchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      toast.error("Confira os dados destacados", { position: "top-center" });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await setCustomer(parsed.data as CustomerDetails);
      setEditing(false);
      toast.success("Dados salvos para o pedido", { position: "top-center" });
    } finally {
      setBusy(false);
    }
  }

  const text = (key: keyof FormState, label: string, placeholder: string, extra?: string, span?: string) => (
    <label className={`block space-y-1 text-sm ${span ?? ""}`}>
      <span>{label}</span>
      <input
        value={String(form[key])}
        onChange={(e) => {
          const raw = e.target.value;
          const value = key === "cpf" ? maskCPF(raw) : key === "phone" ? maskPhone(raw) : key === "zip" ? maskZip(raw) : key === "state" ? raw.toUpperCase().slice(0, 2) : raw;
          field(key, value);
        }}
        placeholder={placeholder}
        className="w-full border bg-background px-3 py-2 text-sm outline-none focus-visible:border-gold"
        {...(extra ? { name: extra } : {})}
      />
      {errors[key] && <span className="block text-xs text-destructive">{errors[key]}</span>}
    </label>
  );

  return (
    <form onSubmit={submit} className="space-y-3 border bg-secondary/40 p-4">
      <div>
        <p className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="size-4 text-gold" />Seus dados para entrega</p>
        <p className="mt-1 text-xs text-muted-foreground">Usamos CPF e endereço para emitir a ficha do pedido e combinar a entrega.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {text("name", "Nome completo", "Nome e sobrenome", "name", "sm:col-span-2")}
        {text("cpf", "CPF", "000.000.000-00", "cpf")}
        {text("phone", "WhatsApp", "(00) 00000-0000", "phone")}
        {text("street", "Rua", "Rua, avenida…", "street", "sm:col-span-2")}
        {text("number", "Número", "120 ou S/N", "number")}
        {text("complement", "Complemento", "Apto, bloco…", "complement")}
        {text("district", "Bairro", "Bairro", "district")}
        {text("zip", "CEP", "00000-000", "zip")}
        {text("city", "Cidade", "Cidade", "city")}
        {text("state", "UF", "RN", "state")}
      </div>
      <label className="flex items-start gap-2 text-xs text-muted-foreground">
        <input type="checkbox" checked={form.consent} onChange={(e) => field("consent", e.target.checked)} className="mt-0.5 size-4 accent-gold" />
        <span>Autorizo o uso desses dados para entrega e atendimento deste pedido.</span>
      </label>
      {errors["consent"] && <p className="text-xs text-destructive">{errors["consent"]}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy}>{busy ? "Salvando…" : "Salvar dados"}</Button>
        {customer && <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancelar</Button>}
      </div>
    </form>
  );
}
