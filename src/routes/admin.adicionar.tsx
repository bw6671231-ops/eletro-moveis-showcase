import { createFileRoute } from "@tanstack/react-router";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { adminHead } from "@/lib/admin-products";
export const Route = createFileRoute("/admin/adicionar")({
  head: () => adminHead("Adicionar produto"),
  component: () => <ProductEditor />,
});
