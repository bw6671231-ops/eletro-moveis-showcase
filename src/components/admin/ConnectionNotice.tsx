import { LockKeyhole } from "lucide-react";
export function ConnectionNotice() {
  return (
    <div role="status" className="flex gap-3 border-l-4 border-gold bg-muted px-4 py-4 text-sm">
      <LockKeyhole className="mt-0.5 size-5 shrink-0 text-walnut" />
      <div>
        <p className="font-semibold">Gestão de produtos ainda não liberada</p>
        <p className="mt-1 leading-relaxed text-muted-foreground">
          A loja Shopify ainda não foi reivindicada e as credenciais próprias de gestão não foram
          conectadas. O cadastro pode ser preenchido, mas salvar, editar, excluir e restaurar só
          estarão disponíveis após essa conexão.
        </p>
      </div>
    </div>
  );
}
