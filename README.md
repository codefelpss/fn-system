# FN Texturas — Sistema de Gestão

Sistema de gestão interno da **FN Texturas**, fabricante e aplicadora de texturas
marmorizadas decorativas para paredes (revestimento à base de pó de mármore).

Este projeto replica a arquitetura de um sistema irmão (voltado a uma consultoria
ambiental), adaptado para a FN Texturas: **sem os módulos de Documentos e
Contratos**, e com um tema visual próprio — **Mármore & Ouro** — no lugar do
verde corporativo original.

## Stack

- [Vite](https://vitejs.dev/) + [React 18](https://react.dev/) + TypeScript
- [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) (Radix UI primitives)
- [React Router](https://reactrouter.com/) em modo `HashRouter`
- [TanStack Query](https://tanstack.com/query) para data-fetching
- [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) para formulários e validação
- [Supabase](https://supabase.com/) (Postgres + Auth) como backend — sem `service_role` no cliente, tudo via Row Level Security
- [Recharts](https://recharts.org/) para os gráficos de Relatórios
- [Electron](https://www.electronjs.org/) (opcional) para empacotar como app desktop Windows
- [Vitest](https://vitest.dev/) para testes

## Módulos

| Módulo | Rota | Admin | Funcionário |
| --- | --- | --- | --- |
| Dashboard | `/dashboard` | ✅ | ✅ |
| Clientes | `/clientes` | ✅ | ✅ |
| Acabamentos (catálogo) | `/servicos` | ✅ | ✅ |
| Agenda | `/agenda` | ✅ | ✅ |
| Financeiro | `/financeiro/*` | ✅ | ❌ |
| Relatórios | `/relatorios` | ✅ | ❌ |
| Configurações | `/configuracoes` | ✅ | ❌ |

O controle de acesso é aplicado em duas camadas:

1. **Frontend** — `src/lib/permissions.ts` + `usePermissions` + `ProtectedRoute` escondem
   rotas e itens de menu que o papel do usuário não pode acessar.
2. **Banco de dados** — Row Level Security no Postgres (Supabase) garante o mesmo
   isolamento mesmo que alguém chame a API diretamente. A tabela `finance_entries`
   só é visível/editável por `role = 'admin'`.

Este é um sistema de **empresa única** na prática (a FN Texturas), mas mantém o
isolamento por `company_id` + RLS como camada de segurança interna.

## Configuração do Supabase

1. Crie um projeto em [supabase.com](https://supabase.com) (ou rode localmente com a Supabase CLI: `npx supabase start`, usando o `supabase/config.toml` deste repositório).
2. Aplique a migration em `supabase/migrations/20260101000000_init_schema.sql` — via SQL Editor do painel, ou `npx supabase db push` se estiver usando a CLI.
3. Copie `.env.example` para `.env` e preencha:
   ```
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-anon-key
   SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key   # usada apenas pelo script create-admin, nunca no frontend
   ```

### Criando a empresa e o admin inicial

A empresa e o primeiro usuário admin são criados **uma única vez**, por fora do
app, com:

```sh
npm run create-admin -- --company "FN Texturas" --name "Seu Nome" --email voce@empresa.com --password "escolha-uma-senha"
```

Depois disso, novos funcionários entram sozinhos pela aba **Convite** da tela de
login, usando o código gerado em **Configurações**.

## Rodando localmente

```sh
npm install
npm run dev
```

Abra `http://localhost:8080`.

## Scripts

| Script | O que faz |
| --- | --- |
| `npm run dev` | Sobe o servidor de desenvolvimento |
| `npm run build` | Type-check (`tsc -b`) + build de produção |
| `npm run lint` | ESLint |
| `npm run test` | Testes unitários (Vitest) |
| `npm run create-admin` | Cria a empresa + usuário admin inicial |
| `npm run smoke-test` | Valida variáveis de ambiente, build e conectividade com o Supabase |
| `npm run ui-check` | Sobe o preview de produção e tira um screenshot da tela de Login (Playwright) |
| `npm run electron:dev` | Roda o app empacotado no Electron, em modo desenvolvimento |
| `npm run electron:build` | Gera o instalador Windows (electron-builder) |

## Tema visual — Mármore & Ouro

Os tokens de design (`src/index.css`, `tailwind.config.ts`) substituem
completamente a paleta verde do projeto original por uma paleta inspirada em
mármore Carrara e acabamentos dourados:

- **Fundo**: branco-marfim (`--background`), como o mármore Carrara.
- **Destaque/CTA**: dourado envelhecido (`--primary`).
- **Sidebar**: grafite escuro, como uma bancada de mármore preto.
- **Tipografia**: títulos em `Cormorant Garamond` (serifada, elegante), corpo de
  texto em `Inter`.
- `MarbleBackground` (`src/components/layout/MarbleBackground.tsx`) gera veios de
  mármore sutis apenas com gradientes CSS e SVG, sem depender de imagens
  externas — usado no fundo do Login e como hero discreto no Dashboard.
- Cards usam a classe `.card-elevated`: borda em tom pedra, sombra suave, e um
  brilho dourado sutil (`--shadow-gold`) no hover.

## Diferenças em relação ao projeto original (florescer-system)

- **Removido por completo**: os módulos de **Documentos** e **Contratos**
  (páginas, rotas, tabelas `documents`/`contracts`, tipo `Module` correspondente).
  Lançamentos financeiros e eventos de agenda que antes dependiam de um
  `contract_id` agora se vinculam diretamente a `client_id` + `service_id`.
- **Renomeado conceitualmente**: o módulo "Serviços" tornou-se o catálogo de
  **Acabamentos** (`services`), com campos específicos do produto (tom/cor,
  preço por m², unidade).
- **Tema visual**: paleta verde corporativa substituída pelo tema Mármore &
  Ouro (seção acima).

## Limitações conhecidas

- As telas autenticadas (Dashboard, Clientes, Financeiro etc.) só podem ser
  conferidas visualmente após conectar um projeto Supabase real e criar o
  admin inicial — sem isso, o `ProtectedRoute` redireciona sempre para o
  Login. A tela de Login (única acessível sem backend) foi conferida
  visualmente com `npm run ui-check`.

## Instalando o app desktop (Electron)

O instalador (`instalador/*.exe`, gerado por `npm run electron:build`) **não é
assinado digitalmente** — assinatura de código é um certificado pago de uma
autoridade certificadora. Sem ela, o Windows SmartScreen mostra o aviso "O
Windows protegeu o computador" ao rodar o instalador pela primeira vez em uma
máquina. Isso **não** indica vírus ou problema de segurança real, apenas que o
Windows não reconhece o publicador. Para instalar:

1. Dê duplo-clique no instalador.
2. Na tela azul do SmartScreen, clique em **"Mais informações"**.
3. Clique em **"Executar assim mesmo"**.
4. A instalação prossegue normalmente.

Esse aviso aparece uma vez por máquina (na primeira instalação), não toda vez
que o app é aberto depois de instalado. Para eliminar o aviso de vez, é
necessário assinar o executável com um certificado de assinatura de código
(tradicional, pago por ano) ou usar o Azure Trusted Signing da Microsoft —
ambos exigem configuração adicional em `electron-builder.yml` (`win.certificateFile`/`certificatePassword`, ou o provedor de assinatura da Azure).
