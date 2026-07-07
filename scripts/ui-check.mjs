#!/usr/bin/env node
/**
 * Sobe o preview de produção e tira screenshots das telas públicas
 * (a tela de Login, com o tema Mármore & Ouro) para conferência visual.
 * Telas autenticadas exigem um backend Supabase configurado com uma sessão
 * válida — rode o app manualmente (`npm run dev`) para conferi-las depois
 * do login.
 *
 * Uso: node scripts/ui-check.mjs
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const PORT = 4173;
const BASE_URL = `http://localhost:${PORT}`;
const OUTPUT_DIR = "ui-check-screenshots";

function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) return resolve();
      } catch {
        // still starting up
      }
      if (Date.now() - start > timeoutMs) {
        return reject(new Error("Timeout esperando o servidor de preview subir."));
      }
      setTimeout(attempt, 500);
    };
    attempt();
  });
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true });

  const preview = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], {
    stdio: "inherit",
    shell: true,
  });

  try {
    await waitForServer(BASE_URL);

    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

    await page.goto(`${BASE_URL}/#/`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUTPUT_DIR}/login.png`, fullPage: true });
    console.log(`Screenshot salvo em ${OUTPUT_DIR}/login.png`);

    await browser.close();
  } finally {
    preview.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
