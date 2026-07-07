#!/usr/bin/env node
/**
 * Cria a empresa FN Texturas (uma única vez) e o usuário admin inicial.
 *
 * Uso:
 *   node scripts/create-admin.mjs --company "FN Texturas" --name "Seu Nome" --email voce@empresa.com --password "escolha-uma-senha"
 *
 * Requer no .env (nunca exposto no frontend):
 *   VITE_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   VITE_SUPABASE_ANON_KEY
 */
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config();

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const value = argv[i + 1];
      args[key] = value;
      i += 1;
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const company = args.company;
  const name = args.name;
  const email = args.email;
  const password = args.password;

  if (!company || !name || !email || !password) {
    console.error(
      'Uso: node scripts/create-admin.mjs --company "FN Texturas" --name "Seu Nome" --email voce@empresa.com --password "senha"'
    );
    process.exit(1);
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error(
      "Defina VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY no arquivo .env antes de rodar este script."
    );
    process.exit(1);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log(`Criando usuário ${email}...`);
  const { data: userData, error: createUserError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (createUserError) {
    console.error("Erro ao criar usuário:", createUserError.message);
    process.exit(1);
  }

  console.log("Autenticando como o novo usuário para criar a empresa...");
  const authClient = createClient(supabaseUrl, anonKey);
  const { error: signInError } = await authClient.auth.signInWithPassword({ email, password });

  if (signInError) {
    console.error("Erro ao autenticar novo usuário:", signInError.message);
    process.exit(1);
  }

  const { data: companyData, error: rpcError } = await authClient.rpc("create_company_and_admin", {
    p_company_name: company,
    p_full_name: name,
  });

  if (rpcError) {
    console.error("Erro ao criar empresa e admin:", rpcError.message);
    process.exit(1);
  }

  console.log("\nTudo pronto! 🎉");
  console.log(`Empresa: ${companyData.name}`);
  console.log(`Código de convite: ${companyData.invite_code}`);
  console.log(`Admin: ${name} <${email}>`);
  console.log(`\nUser ID: ${userData.user.id}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
