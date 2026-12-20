import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

const SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET ?? "dev-secret-change-me"
);

export const SESSION_COOKIE = "bh_session";

export type SessionUser = {
  id: string;
  nama: string;
  email: string;
  role: string;
  level: string;
  reputasiScore: number;
};

export async function createSession(user: {
  id: string;
  nama: string;
  email: string;
  role: string;
}): Promise<string> {
  return new SignJWT({ nama: user.nama, email: user.email, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(SECRET);
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub ?? "" },
      select: {
        id: true,
        nama: true,
        email: true,
        role: true,
        level: true,
        reputasiScore: true,
      },
    });
    return user as SessionUser | null;
  } catch {
    return null;
  }
}

export const getCurrentUser = cache(getSession);

export async function requireUser() {
  const user = await getSession();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

export async function requireAdmin() {
  const user = await getSession();
  if (!user || user.role !== "ADMIN") throw new Error("FORBIDDEN");
  return user;
}
