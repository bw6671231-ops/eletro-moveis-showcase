import { createFileRoute } from "@tanstack/react-router";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { adminHead } from "@/lib/admin-products";
export const Route = createFileRoute("/admin/editar/$id")({
  head: () => adminHead("Editar produto"),
  component: Edit,
});
function Edit() {
  const { id } = Route.useParams();
  return <ProductEditor id={id} />;
}
