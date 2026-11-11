# Decisões técnicas registradas

Este documento registra escolhas já tomadas. Mudanças devem ser justificadas neste arquivo e refletidas na arquitetura de dados quando aplicável.

## 2026-11 — Aplicação nova isolada

**Decisão:** criar o novo sistema em `dreamrocket/novo/`, sem reescrever as páginas existentes.

**Motivo:** o site atual precisa permanecer disponível durante a modernização. O script `scripts/build-netlify.mjs` monta um único `dist/` com a aplicação legada, a aplicação `aurea_engenharia` e a nova central.

**Consequência:** não editar a pasta `dist/` manualmente e não remover cópias legadas do script de build.

## 2026-11 — React + TypeScript + Vite

**Decisão:** o novo frontend usa React, TypeScript e Vite, tomando como referência de organização e experiência a aplicação em `C:\Users\36953268832\Downloads\modernizacao`.

**Motivo:** permite evoluir por componentes e manter tipagem, enquanto é leve para publicar no Netlify.

**Comando de desenvolvimento oficial:**

```powershell
npx vite --host=0.0.0.0 --port=8081 --strictPort
```

## 2026-11 — Publicação de transição

**Decisão:** publicar inicialmente em `/novo.html` com assets em `/novo-assets/`.

**Motivo:** evita impactar `index.html`. Rotas via hash permitem trocar futuramente de `novo.html#/...` para `/#/...` sem uma alteração estrutural de rota no Netlify.

**Promoção futura:** gerar o conteúdo da nova aplicação em `index.html`, preservar `/novo.html` como redirecionamento e, se necessário, publicar o site anterior em uma rota de legado previamente definida.

## 2026-11 — Dados e imagens

**Decisão:** Firebase Authentication + Firebase Realtime Database + Cloudinary.

**Motivo:** Firebase e Cloudinary já existem no sistema atual. Isso diminui o risco e permite reutilizar conhecimento, padrões e parte das integrações existentes. Cloudinary guarda arquivos; o RTDB guarda somente dados e referências aos arquivos.

**Regras:**

- Nenhuma configuração Firebase é adicionada até criar um projeto/base apropriado e revisar as Firebase Rules.
- Nenhum segredo, chave administrativa ou preset de upload assinado é enviado ao frontend ou ao Git.
- A modelagem deve seguir `ARQUITETURA-DADOS.md`, especialmente o isolamento por `empresaId` e os índices pequenos de consulta.

## 2026-11 — Clientes compartilhados e operação isolada

**Decisão:** manter `clientes/{clienteId}` como cadastro canônico global e vincular clientes às empresas através de `relacoesClienteEmpresa/{empresaId}/{clienteId}`.

**Motivo:** evita cadastros duplicados, possibilita histórico consolidado e permite filtrar por empresa. Serviços, financeiro e configurações continuam pertencendo à empresa de origem.

**Segurança:** visualização consolidada somente para quem tiver acesso a todas as empresas que possuem registros daquele cliente.

## 2026-11 — Páginas comuns e módulos específicos

**Decisão:** Empresas clientes, Clientes, Serviços, Lista de Serviços e Financeiro são implementados uma vez em `CompanyWorkspace.tsx` e recebem a empresa ativa por configuração.

**Motivo:** uma correção de fluxo, cálculo ou interface é aplicada simultaneamente às três empresas, evitando cópias divergentes do mesmo código.

**Exceção controlada:** funcionalidades exclusivas devem ser encaixadas como módulos no ponto apropriado. A primeira é o módulo **Aplicação DTF** da BellaGi, exibido apenas no cadastro de serviço e contendo local na camiseta e tamanho da arte. Não deve ser copiado para os demais formulários.

## 2026-11 — Serviços completos em componente dedicado

**Decisão:** concentrar a lista e o cadastro de serviços em `novo/src/components/ServiceModule.tsx`, deixando `CompanyWorkspace.tsx` responsável somente pela estrutura comum do painel e pela navegação.

**Escopo compartilhado:** busca e filtros; lista de orçamentos e ordens de serviço; aprovação rápida; cliente e empresa solicitante; itens, custos e despesas; valor, desconto e margem prevista; condições de pagamento; histórico de trabalho; etapa operacional.

**Motivo:** o fluxo de serviço tem mais regras que os demais cadastros. Mantê-lo isolado reduz a complexidade do painel e faz qualquer correção comum chegar às três empresas. A extensão DTF da BellaGi continua condicional e não cria uma cópia do formulário.
