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
- Use Shopify Storefront API as the sole source of purchasable products and carts; never duplicate commerce state in Cloud.
- Store published site settings and drafts in Cloud with separate administrator roles; anonymous readers receive published fields only.
- Keep custom Shopify administration blocked until store-owned Admin API credentials are provided; tool access is not runtime access.
- Use TanStack leaf routes and shared store components for public pages; the existing password-only admin uses a shared /admin layout and server-validated signed sessions on every private operation. This preserves the owner’s password-only access.
- Archive removed Shopify products and restore them as drafts, never permanently delete them, so the Excluded area retains recoverable records.
- Keep Shopify administration in session-protected server functions with store-owned credentials; do not use agent tools as runtime APIs or mirror products in Cloud.
- Read orders and customer sheets directly from Shopify in session-protected functions without caching private responses; cart attributes supply CPF and structured delivery fields, avoiding duplicated commerce data.
- Keep admin navigation metadata shared by the sidebar and overview so editing destinations stay consistent; copy the private panel link from the current origin without exposing it in public navigation.
