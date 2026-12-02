import { createFileRoute } from "@tanstack/react-router";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import { adminHead } from "@/lib/admin-products";
export const Route = createFileRoute("/admin/pagamentos")({
  head: () => adminHead("Configurações de pagamento"),
  component: () => <SettingsPanel section="payments" />,
});
