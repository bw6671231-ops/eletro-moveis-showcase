const domain = "screenshot-replica-7j6hw-00ns2zzv.myshopify.com";
export async function shopifyAdminRequest<T>(
  clientId: string,
  clientSecret: string,
  query: string,
  variables: Record<string, unknown>,
): Promise<T> {
  // Tokens stay request-local; no durable state is kept in worker globals.
  const tokenResponse = await fetch(`https://${domain}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });
  if (!tokenResponse.ok)
    throw new Error("Não foi possível conectar à gestão Shopify. Confira as credenciais da loja.");
  const token = (await tokenResponse.json()) as { access_token?: string };
  if (!token.access_token) throw new Error("A conexão Shopify não foi autorizada.");
  const response = await fetch(`https://${domain}/admin/api/2026-10/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token.access_token },
    body: JSON.stringify({ query, variables }),
  });
  const result = (await response.json()) as { data?: T; errors?: unknown[] };
  if (!response.ok || result.errors?.length || !result.data)
    throw new Error(
      "A Shopify não concluiu a operação. Confira a conexão e as permissões do aplicativo.",
    );
  return result.data;
}
