import { createFileRoute } from "@tanstack/react-router";
import { ProductList } from "@/components/admin/ProductList";
import { adminHead } from "@/lib/admin-products";
export const Route = createFileRoute("/admin/excluidos")({
  head: () => adminHead("Excluídos"),
  component: () => <ProductList excluded />,
});
