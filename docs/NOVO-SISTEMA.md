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
