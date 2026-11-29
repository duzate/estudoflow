# Supabase

O frontend usa Supabase Auth para login. Para os dados de estudo, ele chama a API própria em `api/data.js`, hospedada como função serverless na Vercel. Essa API valida o token do Supabase Auth e só então lê ou grava a linha daquele usuário em `public.user_data`. A chave administrativa do banco é usada apenas no servidor.

## Configuração

1. No Supabase, abra **SQL Editor** e execute [`supabase/schema.sql`](supabase/schema.sql).
2. Copie a **Project URL** e a chave pública **anon/publishable** em **Project Settings → API**.
3. Para rodar o frontend, crie `.env.local` na raiz com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. Na Vercel, configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL` e `SUPABASE_ANON_KEY`. Faça um novo deploy após salvar as variáveis.
5. Em **Authentication → URL Configuration**, defina a URL local e a URL de produção como URLs permitidas. Para testar a função API localmente, use `npx vercel dev` na raiz do projeto.

O endpoint valida o token com Supabase Auth e consulta o banco usando o próprio JWT do usuário. Assim, as políticas RLS continuam aplicadas também às chamadas da API, e não é necessário configurar uma chave `service_role`.

O primeiro login carrega os dados da conta. Se a linha ainda não existir, o app envia os dados locais atuais para a nuvem. Depois, alterações são sincronizadas automaticamente; o navegador também mantém uma cópia local.
