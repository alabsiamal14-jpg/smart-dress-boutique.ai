/** Generates one-time random owner passwords. No hardcoded default passwords. */
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const DIR = path.join(process.cwd(), "data");
const FILE = path.join(DIR, "initial-credentials.json");

type Credentials = Record<string, string>;

function strong(): string {
  return `Sm@rt-${randomBytes(9).toString("base64url")}-${Date.now().toString(36).slice(-4)}`;
}

async function read(): Promise<Credentials> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as Credentials;
  } catch {
    return {};
  }
}

async function write(values: Credentials): Promise<void> {
  await mkdir(DIR, { recursive: true });
  await writeFile(FILE, JSON.stringify(values, null, 2), { encoding: "utf8", mode: 0o600 });
}

/** Env value wins; otherwise a random password is generated once and stored locally. */
export async function ownerPassword(label: string, envName?: string): Promise<string> {
  const fromEnv = envName ? process.env[envName] : undefined;
  if (fromEnv && fromEnv.length >= 10) return fromEnv;

  const values = await read();
  if (values[label]) return values[label];
  const password = strong();
  values[label] = password;
  await write(values);
  return password;
}
