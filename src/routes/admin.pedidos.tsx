import { createFileRoute } from "@tanstack/react-router";
import { OrderList } from "@/components/admin/OrderList";
import { adminHead } from "@/lib/admin-products";
export const Route = createFileRoute("/admin/pedidos")({
  head: () => adminHead("Pedidos e fichas de clientes"),
  component: OrderList,
});