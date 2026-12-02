import { useSession } from "@tanstack/react-start/server";
export async function requireProductAdmin(secret: string) {
  const session = await useSession<{ admin?: boolean }>({
    password: secret,
    name: "eletro-admin",
    maxAge: 60 * 60 * 12,
    cookie: { httpOnly: true, secure: true, sameSite: "lax", path: "/" },
  });
  if (!session.data.admin) throw new Error("Não autorizado");
}
