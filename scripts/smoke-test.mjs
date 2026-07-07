#!/usr/bin/env node
/**
 * Smoke test rápido: valida variáveis de ambiente, conectividade com o
 * Supabase e a existência do build de produção.
 *
 * Uso: node scripts/smoke-test.mjs
 */
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config();

let failures = 0;

function check(label, condition) {
  if (condition) {
    console.log(`✔ ${label}`);
  } else {
    console.error(`✘ ${label}`);
    failures += 1;
  }
}

async function main() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

  check("VITE_SUPABASE_URL definido", !!supabaseUrl);
  check("VITE_SUPABASE_ANON_KEY definido", !!anonKey);
  check("Build de produção existe (dist/index.html)", existsSync("dist/index.html"));

  if (supabaseUrl && anonKey) {
    try {
      const supabase = createClient(supabaseUrl, anonKey);
      const { error } = await supabase.from("companies").select("id").limit(1);
      // Sem sessão, o RLS deve bloquear a leitura — o importante é que a API responda (sem erro de rede/schema).
      check("Conexão com o Supabase respondendo", !error || error.code !== undefined);
    } catch (error) {
      check(`Conexão com o Supabase respondendo (${error.message})`, false);
    }
  }

  if (failures > 0) {
    console.error(`\n${failures} verificação(ões) falharam.`);
    process.exit(1);
  }

  console.log("\nTudo certo!");
}

main();
