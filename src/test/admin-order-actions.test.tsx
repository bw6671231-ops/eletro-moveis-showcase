import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Dialog } from "../components/ui/dialog";
import { OrderDetails } from "../components/admin/OrderList";
import { adminOrderFixture } from "./fixtures/admin-order";
vi.mock("../lib/admin-orders.functions", () => ({ listAdminOrders: vi.fn(), updateAdminOrder: vi.fn() }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
describe("ações da ficha do pedido", () => {
  it("copia os dados completos do cliente e os produtos", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(<QueryClientProvider client={new QueryClient()}><Dialog open><OrderDetails order={adminOrderFixture} /></Dialog></QueryClientProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Copiar ficha" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    const copied = writeText.mock.calls[0]?.[0];
    expect(copied).toContain("52998224725");
    expect(copied).toContain("Maria Silva");
    expect(copied).toContain("84999999999");
    expect(copied).toContain("Rua das Flores");
    expect(copied).toContain("Mesa");
  });
  it("aciona a impressão da ficha selecionada", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    render(<QueryClientProvider client={new QueryClient()}><Dialog open><OrderDetails order={adminOrderFixture} /></Dialog></QueryClientProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Imprimir" }));
    expect(print).toHaveBeenCalledOnce();
  });
});