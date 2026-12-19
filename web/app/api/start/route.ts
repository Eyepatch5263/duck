import { anonymousDemo } from "../../../lib/auth-config";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
export async function GET() {
  if (!anonymousDemo) return new Response(null, { status: 404 });
  const jar = await cookies();
  if (!/^[a-f0-9]{64}$/.test(jar.get("br_demo")?.value ?? ""))
    jar.set("br_demo", randomBytes(32).toString("hex"), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 604800,
    });
  return new Response(null, { status: 303, headers: { location: "/app" } });
}
