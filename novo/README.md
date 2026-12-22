# Central de Empresas

## Alterações de banco de dados

Sempre que uma alteração exigir tabelas, colunas, funções, buckets ou políticas do Supabase, crie ou atualize o SQL correspondente em `supabase/` e informe qual arquivo executar no SQL Editor antes de usar a funcionalidade. Considere a migração pendente até o usuário confirmar que a executou.

Aplicação React + TypeScript + Vite que será publicada temporariamente em `novo.html` dentro de `dreamrocketadm.netlify.app`.

## Desenvolvimento

```powershell
npx vite --host=0.0.0.0 --port=8081 --strictPort
```

Abra `http://127.0.0.1:8081/novo.html`. As rotas são mantidas no hash para funcionarem tanto em `novo.html` quanto, futuramente, em `index.html`:

- `#/empresa/bellagi`
- `#/empresa/dreamrocket`
- `#/empresa/geracao-3dmais`
- `#/casa`
- `#/casa/mesada`

## Login e Supabase

O login por e-mail e senha usa Supabase Auth. Crie um projeto Supabase, copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (publishable/anon key). Nunca use a `service_role` no navegador. Reinicie o Vite após alterar variáveis.

Execute `supabase/schema.sql` no SQL Editor do projeto. O schema prepara perfis, empresas e vínculos com RLS habilitado; usuários e vínculos devem ser provisionados por um administrador. Sem as variáveis, a tela informa que o Supabase não está configurado; o botão de prévia local permite inspecionar a seleção de empresas, sem autenticação real.

O Cloudinary será usado para imagens/anexos: defina `VITE_CLOUDINARY_CLOUD_NAME` e `VITE_CLOUDINARY_UNSIGNED_PRESET` quando a tela de upload for implementada. Não coloque API secret do Cloudinary no frontend.

O app ainda mantém dados operacionais demonstrativos em memória. O login conectado já valida credenciais no Supabase e a seleção de empresa vem depois dele; a associação real dos usuários à seleção será ligada quando o provisionamento de membros for configurado.

### Solicitação de acesso e níveis

A tela `#/solicitar-acesso` autentica com Google e envia nome completo e nascimento à RPC `submit_access_request`. O banco cria/atualiza perfil como `pending` e nível 20 sem permitir que o usuário altere esses campos diretamente. No Supabase, habilite Google em Authentication → Providers e adicione `http://localhost:8081/**` em Authentication → URL Configuration. No Google Cloud, configure o OAuth Client ID/secret e use como callback URI o callback mostrado pelo Supabase no provedor Google. Níveis previstos: 0 superuser, 10 administrador, 20 moderador (número menor representa mais acesso). A tela administrativa de aprovação ainda será criada; até lá, aprovações e mudanças de nível exigem ação administrativa segura no banco.
