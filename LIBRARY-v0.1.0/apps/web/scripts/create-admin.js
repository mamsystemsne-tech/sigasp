import { createInterface } from "node:readline/promises";
import { StringDecoder } from "node:string_decoder";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { hashPassword, verifyPassword } from "../lib/auth/password.js";

const prisma = new PrismaClient();
const accountSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(12).max(256),
});

async function promptHidden(prompt) {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    throw new Error("Admin provisioning must run from an interactive terminal.");
  }

  process.stdout.write(prompt);
  input.setRawMode(true);
  input.resume();
  const decoder = new StringDecoder("utf8");

  return new Promise((resolve, reject) => {
    let value = "";
    const cleanup = () => {
      input.off("data", onData);
      input.setRawMode(false);
      process.stdout.write("\n");
    };
    const onData = (buffer) => {
      for (const character of decoder.write(buffer)) {
        if (character === "\u0003" || character === "\u0004") {
          cleanup();
          reject(new Error("Admin provisioning cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(value);
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = Array.from(value).slice(0, -1).join("");
        } else {
          value += character;
        }
      }
    };
    input.on("data", onData);
  });
}

async function createAdmin() {
  const configuredName = process.env.ADMIN_NAME?.trim();
  const configuredEmail = process.env.ADMIN_EMAIL?.trim();
  const configuredPassword = process.env.ADMIN_PASSWORD;
  const requiresPrompt = !configuredName || !configuredEmail || !configuredPassword;
  const canPrompt = process.stdin.isTTY && typeof process.stdin.setRawMode === "function";

  if (requiresPrompt && !canPrompt) {
    throw new Error("Admin provisioning must run from an interactive terminal.");
  }

  let name = configuredName;
  let email = configuredEmail;
  if (!configuredName || !configuredEmail || !configuredPassword) {
    const prompts = createInterface({ input: process.stdin, output: process.stdout });
    name = configuredName || await prompts.question("Nom de l’administrateur : ");
    email = configuredEmail || await prompts.question("Adresse e-mail : ");
    prompts.close();
  }

  const password = configuredPassword || await promptHidden("Mot de passe (12 caractères minimum, saisie masquée) : ");
  const parsed = accountSchema.safeParse({ name, email, password });
  if (!parsed.success) {
    throw new Error("Nom, adresse e-mail ou mot de passe invalide.");
  }

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, isActive: true, passwordHash: true, role: true },
  });
  if (existing) {
    if (
      existing.role === "ADMIN"
      && existing.isActive
      && await verifyPassword(parsed.data.password, existing.passwordHash)
    ) {
      console.info("Compte administrateur déjà configuré.");
      return;
    }
    throw new Error("Un compte existe déjà pour cette adresse e-mail.");
  }

  await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: await hashPassword(parsed.data.password),
      role: "ADMIN",
    },
  });
  console.info("Compte administrateur créé.");
}

try {
  await createAdmin();
} catch (error) {
  const safeMessages = new Set([
    "Admin provisioning must run from an interactive terminal.",
    "Admin provisioning cancelled.",
    "Nom, adresse e-mail ou mot de passe invalide.",
    "Un compte existe déjà pour cette adresse e-mail.",
  ]);
  const message = error instanceof Error && safeMessages.has(error.message)
    ? error.message
    : "Admin provisioning failed; verify the database connection and configuration.";
  console.error(message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
