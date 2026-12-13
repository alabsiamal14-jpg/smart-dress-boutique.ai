/**
 * Authentication for the standalone JSON admin (/admin) and its APIs.
 * No default password: the password is chosen on first run and stored hashed.
 */
import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";
import { hashPassword, verifyPassword } from "./password";
import { PREVIEW_MODE } from "./runtime";

const DIR = path.join(process.cwd(), "data");
const FILE = path.join(DIR, "admin-auth.json");
export const LOCAL_SESSION_COOKIE = "jumla_local_admin_session";
const TTL_MS = 12 * 60 * 60 * 1000;

type AuthFile = { passwordHash: string; sessions: { token: string; expiresAt: string }[] };

async function readFileState(): Promise<AuthFile | null> {
  try {
    const parsed = JSON.parse(await readFile(FILE, "utf8")) as AuthFile;
    return parsed?.passwordHash ? parsed : null;
  } catch {
    return null;
  }
}

async function writeFileState(state: AuthFile): Promise<void> {
  await mkdir(DIR, { recursive: true });
  const temp = `${FILE}.${randomBytes(3).toString("hex")}.tmp`;
  await writeFile(temp, JSON.stringify(state, null, 2), { encoding: "utf8", mode: 0o600 });
  await rename(temp, FILE);
}

export async function localAdminConfigured(): Promise<boolean> {
  return Boolean(await readFileState());
}

export async function setLocalAdminPassword(password: string): Promise<void> {
  const state = (await readFileState()) ?? { passwordHash: "", sessions: [] };
  state.passwordHash = hashPassword(password);
  state.sessions = [];
  await writeFileState(state);
}

export async function checkLocalAdminPassword(password: string): Promise<boolean> {
  const state = await readFileState();
  return state ? verifyPassword(password, state.passwordHash) : false;
}

export async function createLocalAdminSession(): Promise<void> {
  const state = await readFileState();
  if (!state) return;
  const token = randomBytes(32).toString("hex");
  state.sessions = state.sessions.filter(
    (session) => new Date(session.expiresAt).getTime() > Date.now(),
  );
  state.sessions.push({ token, expiresAt: new Date(Date.now() + TTL_MS).toISOString() });
  await writeFileState(state);
  (await cookies()).set(LOCAL_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: TTL_MS / 1000,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function destroyLocalAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
  const state = await readFileState();
  if (state && token) {
    state.sessions = state.sessions.filter((session) => session.token !== token);
    await writeFileState(state);
  }
  cookieStore.delete(LOCAL_SESSION_COOKIE);
}

export async function hasLocalAdminSession(): Promise<boolean> {
  const token = (await cookies()).get(LOCAL_SESSION_COOKIE)?.value;
  if (!token) return false;
  const state = await readFileState();
  if (!state) return false;
  return state.sessions.some(
    (session) =>
      session.token === token && new Date(session.expiresAt).getTime() > Date.now(),
  );
}

export async function isLocalAdmin(): Promise<boolean> {
  if (PREVIEW_MODE) return true;
  return hasLocalAdminSession();
}
