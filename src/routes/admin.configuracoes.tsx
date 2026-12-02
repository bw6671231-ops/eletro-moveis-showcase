import { createFileRoute } from "@tanstack/react-router";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import { adminHead } from "@/lib/admin-products";
export const Route = createFileRoute("/admin/configuracoes")({
  head: () => adminHead("Configurações"),
  component: () => <SettingsPanel section="settings" />,
});
