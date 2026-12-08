<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application boundaries
- Use Cloud as the single source of product, variant stock and order data; carts hold intent only and the server recalculates prices when submitting an order.
- Store published site settings and drafts in Cloud with separate administrator roles; anonymous readers receive published fields only.
- Native commerce mutations run through server functions with the existing signed password-only admin session; database functions execute privileged transactions only for service_role.
- Use TanStack leaf routes and shared store components for public pages; the existing password-only admin uses a shared /admin layout and server-validated signed sessions on every private operation. This preserves the owner’s password-only access.
- Archive removed products and restore them as drafts so Excluded retains recoverable records.
- Save product variants and reserve order stock atomically in SQL; order snapshots preserve historical item prices and customer details.
- Customer orders require server-validated delivery data, durable rate limits and session-scoped idempotency; private sheets remain readable only through signed admin sessions without caching.
- Keep admin navigation metadata shared by the sidebar and overview so editing destinations stay consistent; copy the private panel link from the current origin without exposing it in public navigation.

- Keep the cart checkout in the shared CartDrawer calling native order server functions; show the returned receipt only after persistence succeeds so customer confirmations match durable orders.
