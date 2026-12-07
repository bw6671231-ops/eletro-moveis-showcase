import {
  LayoutDashboard,
  ClipboardList,
  Package,
  Plus,
  Trash2,
  Settings,
  PanelsTopLeft,
  CreditCard,
} from "lucide-react";

export const adminNavigation = [
  {
    to: "/admin",
    label: "Visão geral",
    icon: LayoutDashboard,
    group: "Painel",
    detail: "Sua loja em um só lugar",
  },
  {
    to: "/admin/pedidos",
    label: "Pedidos",
    icon: ClipboardList,
    group: "Minha loja",
    detail: "Pedidos e fichas dos clientes",
  },
  {
    to: "/admin/produtos",
    label: "Produtos",
    icon: Package,
    group: "Minha loja",
    detail: "Catálogo, preços e edição",
  },
  {
    to: "/admin/adicionar",
    label: "Adicionar produto",
    icon: Plus,
    group: "Minha loja",
    detail: "Características, fotos e cores",
  },
  {
    to: "/admin/excluidos",
    label: "Excluídos",
    icon: Trash2,
    group: "Minha loja",
    detail: "Produtos removidos e restauração",
  },
  {
    to: "/admin/personalizar",
    label: "Personalizar meu site",
    icon: PanelsTopLeft,
    group: "Meu site",
    detail: "Logo, fotos, animação e textos",
  },
  {
    to: "/admin/configuracoes",
    label: "Configurações",
    icon: Settings,
    group: "Meu site",
    detail: "Contatos e dados da loja",
  },
  {
    to: "/admin/pagamentos",
    label: "Pagamentos",
    icon: CreditCard,
    group: "Meu site",
    detail: "Pix e instruções de pagamento",
  },
] as const;
