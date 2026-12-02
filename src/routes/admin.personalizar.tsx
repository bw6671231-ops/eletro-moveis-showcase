import { createFileRoute } from "@tanstack/react-router";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import { adminHead } from "@/lib/admin-products";
export const Route = createFileRoute("/admin/personalizar")({
  head: () => adminHead("Personalizar meu site"),
  component: () => <SettingsPanel section="appearance" />,
});
