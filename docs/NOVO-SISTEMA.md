# Novo sistema administrativo

## Objetivo e fase atual

O novo sistema coexistirá com o site legado dentro deste repositório. Durante a transição ele será publicado em:

`https://dreamrocketadm.netlify.app/novo.html`

No futuro, quando for aprovado, o mesmo build será promovido para `index.html`. O endereço provisório deverá continuar redirecionando para o novo início, preservando favoritos antigos.

## Aplicação

- Código: `novo/`
- Stack: React, TypeScript e Vite.
- Desenvolvimento: `npx vite --host=0.0.0.0 --port=8081 --strictPort`
- Entrada local: `http://127.0.0.1:8081/novo.html`.
- Saída publicada: `novo.html` e `novo-assets/` na raiz do `dist/`.
- Rotas: hash routes; exemplo: `novo.html#/empresa/bellagi`.
- Decisões registradas: `DECISOES-TECNICAS.md`.

## Rotas planejadas

| Área | Rota provisória | Rota após promoção |
| --- | --- | --- |
| Seletor | `novo.html#/` | `/#/` |
| BellaGi | `novo.html#/empresa/bellagi` | `/#/empresa/bellagi` |
| DreamRocket | `novo.html#/empresa/dreamrocket` | `/#/empresa/dreamrocket` |
| Geração 3DMais | `novo.html#/empresa/geracao-3dmais` | `/#/empresa/geracao-3dmais` |
| Casa | `novo.html#/casa` | `/#/casa` |
| Mesada | `novo.html#/casa/mesada` | `/#/casa/mesada` |

## Páginas padrão das empresas

Todas as empresas usam a mesma estrutura de rotas abaixo. O identificador da empresa muda, mas a tela é a mesma e recebe apenas a configuração visual e os módulos específicos necessários.

| Função | Rota relativa |
| --- | --- |
| Painel | `/empresa/{empresaId}` |
| Empresas clientes | `/empresa/{empresaId}/empresas` |
| Novo cadastro de empresa | `/empresa/{empresaId}/empresas/novo` |
| Clientes | `/empresa/{empresaId}/clientes` |
| Novo cliente | `/empresa/{empresaId}/clientes/novo` |
| Lista de serviços | `/empresa/{empresaId}/servicos` |
| Novo serviço | `/empresa/{empresaId}/servicos/novo` |
| Financeiro | `/empresa/{empresaId}/financeiro` |
| Aplicações e valores (BellaGi) | `/empresa/bellagi/aplicacoes` |

O componente compartilhado está em `novo/src/components/CompanyWorkspace.tsx`. Configurações das empresas, logos e identidade visual ficam em `novo/src/data/companies.ts`.

O fluxo de serviços compartilhado fica em `novo/src/components/ServiceModule.tsx`. Ele possui lista com busca, filtros e aprovação rápida, além de um formulário por etapas: identificação, itens/custos/despesas, valores e orçamento, pagamentos e histórico de trabalho. A identificação usa autocompletar cruzado: CPF encontra e completa o nome, nome encontra e completa o CPF; CNPJ e nome fantasia seguem o mesmo padrão para empresas. Há também cadastros rápidos de cliente e empresa, que criam, selecionam e vinculam o registro sem sair da ordem de serviço. Campos exclusivos devem permanecer em módulos condicionais dentro desse componente.

Um serviço pode ser salvo como **rascunho** sem nenhum campo obrigatório. Rascunhos aparecem apenas como registros de trabalho a continuar: são excluídos do painel, financeiro, totais, datas operacionais, aprovações e andamento. Ao salvar como serviço, o registro deixa de ser rascunho e participa normalmente dos indicadores.

Para a BellaGi, a ordem de serviço inclui o mapa visual **Artes na camiseta**. As áreas pré-definidas de frente, costas e mangas registram localização, altura, largura e tipo de serviço. O processo pode ser escolhido por arte ou aplicado em massa.

A rota exclusiva **Aplicações e valores** permite criar e arquivar tipos de serviço. Ela começa com `DTF` e `Sublimação`; cada tipo possui todos os 12 locais da camiseta, com um valor opcional para cada um. Tipos arquivados não aparecem em novas seleções, mas continuam nos serviços que já os utilizaram. As áreas ficam em uma fonte única (`novo/src/data/bellagiApplicationAreas.ts`) para impedir divergência entre o mapa do orçamento e a configuração de valores.

O valor configurado para cada área é o **custo pago ao terceirizado por impressão**, não o preço cobrado do cliente. A configuração também guarda quantas artes cabem em uma impressão. Na ordem de serviço, a quantidade de uniformes é informada antes do mapa e cada área selecionada calcula `arredondar para cima(quantidade de uniformes ÷ artes por impressão) × custo por impressão`. O resultado aparece em **Custos a pagar a terceiros**, é preservado no serviço e soma às despesas usadas na margem. Exemplo: capacidade 8 e custo R$ 7 geram R$ 7 de 1 a 8 uniformes, R$ 14 de 9 a 16, e assim por diante.

Cada tipo de aplicação também pode ter um **fornecedor**. No orçamento, as artes indicam seu fornecedor e o rodapé da lista agrupa os totais a pagar por fornecedor, além do total geral de terceirização.

A página **Aplicações e valores** abre com a tabela de tipos ativos e seus fornecedores. Criar um tipo abre um modal para informar tipo e fornecedor; editar abre o modal com custos e capacidades de todas as áreas. Arquivar remove o tipo dos novos orçamentos. Há uma lista opcional de arquivados, com ação para reativá-los.

No estágio atual, os cadastros funcionam apenas durante a sessão do navegador, para validar fluxo e interface; atualizar a página os limpa. A persistência só será ligada quando Firebase Authentication, Realtime Database e as regras de segurança forem configurados.

## Regras de alteração

1. Não modificar páginas legadas para adicionar funcionalidades novas.
2. Não alterar `dist/` manualmente: ele é saída de build e não é versionado.
3. Não incluir configurações do Firebase, credenciais ou chaves administrativas no Git.
4. Toda alteração de esquema, regras do Firebase ou estratégia de imagens deve atualizar `ARQUITETURA-DADOS.md`.
5. Cada empresa deve manter seus dados operacionais isolados, inclusive em índices auxiliares e regras de acesso.

## 2026-12-22 — Registro de trabalho e pendências para as IAs

### Feito hoje

- Empresas cadastradas: implementado arquivamento persistente por `client_businesses.archived`, filtro entre ativas/arquivadas, restauração e modal de confirmação que exige digitar `ARQUIVAR`.
- Clientes: implementado arquivamento persistente por `clients.archived`, busca por nome, CPF, telefone ou e-mail, filtro de ativos/arquivados, restauração e o mesmo modal de confirmação.
- Atualizado `supabase/clients.sql` para incluir as colunas de arquivamento e os vínculos entre empresas e clientes (`client_business_owners`), incluindo função do responsável. O SQL precisa ser executado no projeto Supabase para que o frontend use essas estruturas.
- Formulário de empresa: responsáveis agora são localizados por CPF, nome, e-mail ou telefone; cada vínculo tem uma função predefinida (sócio, proprietário, administrador, diretor, gerente, financeiro, marketing, funcionário ou outro), persistida no campo `client_business_owners.role`.
- Formulário do cliente: inclusão de empresa passou a exigir busca e seleção de uma empresa existente (CNPJ, nome, telefone ou e-mail). A seleção preenche o campo; sem resultado selecionado, adicionar fica desabilitado.
- Formulário do cliente: adicionado desvínculo individual. O modal exige o nome completo da empresa em maiúsculas e remove o vínculo somente do cliente atual, mantendo a empresa e demais vínculos.
- Corrigida a máscara de CPF para exibir `000.000.000-00`, limitar a entrada a 11 dígitos e salvar os dígitos no banco.
- Iniciada proteção contra saída sem salvar no formulário de cliente, com modal **Voltar para edição** / **Salvar e sair**. A tentativa de saída por link hash é interceptada antes da navegação.
- Verificação `npx tsc -b` passou após as alterações mais recentes.

### Pendências e validações

- Confirmar manualmente no navegador a saída sem salvar do endereço `#/empresa/dreamrocket/clientes/editar/{id}` ao clicar em **Empresas**. O usuário relatou que o modal não apareceu na primeira implementação; o clique nos links hash foi então interceptado em fase de captura, mas essa correção ainda precisa de validação interativa no navegador.
- Confirmar no Supabase que a versão atual de `supabase/clients.sql` foi executada. Erros anteriores indicaram ausência de `client_business_owners` e da coluna `client_businesses.archived`; sem aplicar o SQL atualizado, busca/vínculos/arquivamento podem falhar.
- Revisar a política/trigger externa que produziu `relation public.products does not exist` ao executar SQL. A referência não consta nos scripts locais. Se persistir, coletar o erro completo com `CONTEXT` no SQL Editor e corrigir o objeto remoto responsável.
- Fazer validação de fluxo no navegador: arquivar/restaurar cliente e empresa; pesquisar e vincular empresa a cliente; desvincular uma empresa compartilhada e confirmar que os demais clientes continuam vinculados; editar função de responsável e recarregar.
- `npx tsc -b` foi executado; não foi feita validação manual de interface nesta sessão.

### Arquivos principais tocados

- `novo/src/components/CompanyWorkspace.tsx`
- `novo/src/App.tsx`
- `novo/src/types.ts`
- `novo/src/components/ServiceModule.tsx`
- `novo/src/styles.css`
- `novo/supabase/clients.sql`

## 2026-12-23 — Ajustes na página de clientes

- Adicionado campo **Observações do cliente**, separado das notas de cada empresa. Carregamento e gravação usam `public.clients.notes`; o SQL foi ajustado para não zerar esse campo ao reexecutar a migração.
- Na lista de clientes, empresas arquivadas deixaram de aparecer na coluna **Empresa**; o cabeçalho de identificação passou a **CPF**, com máscara `000.000.000-00`; coluna **E-mail** removida (a busca por e-mail continua ativa).
- Situação da associação agora informa explicitamente **Vinculado a [empresa]** ou **Não vinculado a [empresa]**.
- Empresas vinculadas no formulário de cliente passaram a aparecer em dois quadros na mesma linha: **Ativas** e **Arquivadas**. Arquivadas têm estilo distinto e os botões usam ícone de prédio.
- O filtro de empresa vinculada da tabela de clientes foi trocado pelo menu com caixas de seleção; permite selecionar várias empresas, limpar a seleção e filtra clientes associados a pelo menos uma selecionada.
- Última verificação `npx tsc -b` passou. A interface ainda precisa de validação manual no navegador, principalmente o aviso de saída sem salvar e os novos filtros/quadros.
