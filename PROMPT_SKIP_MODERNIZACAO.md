# Prompt para o Skip — modernização completa do DreamRocket

Quero que você atue como arquiteto de software, product designer e desenvolvedor full-stack sênior. Analise todos os arquivos do projeto legado DreamRocket que estou fornecendo e reconstrua o sistema como uma aplicação moderna, responsiva, segura e pronta para uso real. Não entregue apenas um protótipo visual, wireframe, plano ou telas com dados simulados: implemente o sistema funcional completo, com autenticação, persistência, validações, cálculos, relacionamentos, estados de loading/erro/vazio, testes e documentação de execução.

## Objetivo central

O sistema é usado para duas finalidades diferentes:

1. administrar a empresa **DreamRocket**;
2. administrar as **finanças da casa**.

Separe esses dois ambientes de maneira clara no layout, nas rotas, nas permissões e nos dados. Depois do login, mostre apenas os ambientes aos quais o usuário tem acesso. Crie no cabeçalho/sidebar um alternador evidente, rápido e acessível, com as opções **Empresa** e **Casa**. Ao alternar, preserve a sessão, abra o dashboard do ambiente escolhido e troque completamente menu, breadcrumbs, indicadores e identidade contextual. Guarde a última área escolhida por usuário. Nunca misture dados domésticos nos relatórios da empresa, nem dados empresariais nos relatórios domésticos, exceto no fluxo explícito de retirada descrito abaixo.

Os acessos devem ser próprios por área. Um usuário pode ter acesso somente à Empresa, somente à Casa ou a ambas. Dentro de cada área, suporte papéis `admin`, `editor` e `viewer`. Permissões devem ser verificadas no backend/regras da base, nunca apenas ocultadas no front-end. Usuário Google desconhecido deve ficar `pendente` ou sem acesso até aprovação de um administrador; não o crie automaticamente como `ativo`.

## Diretrizes de implementação

- Preserve integralmente as lógicas atuais descritas neste prompt e confirmadas no código legado. Não remova recursos por parecerem incomuns.
- A base será nova, então não é necessário migrar dados antigos, mas todos os campos atuais devem existir no novo modelo, inclusive campos legados com nomes em inglês e estruturas mensais. É permitido acrescentar IDs relacionais, auditoria e campos normalizados.
- Use TypeScript com tipagem estrita, componentes reutilizáveis e separação entre UI, domínio, acesso a dados e cálculos. Se a plataforma tiver uma stack padrão, use-a; caso possa escolher, prefira React/Next.js, componentes acessíveis, formulários com validação por schema e uma camada de repositórios que não acople as regras de negócio ao provedor do banco.
- Use português do Brasil em toda a interface, moeda BRL e datas locais sem erros de fuso horário. Datas civis devem ser armazenadas como `YYYY-MM-DD`; instantes de auditoria em UTC ISO.
- Todo valor monetário deve ser tratado em centavos inteiros ou decimal seguro. Não use `float` de JavaScript como fonte de verdade financeira. Arredonde de modo determinístico e teste diferenças de centavos em parcelas.
- Implemente desktop, tablet e celular. Tabelas extensas precisam ter versão responsiva útil (cards/colunas prioritárias), cabeçalho fixo quando adequado e sem rolagem horizontal destrutiva.
- Crie design profissional, leve e consistente com a marca DreamRocket. Use o logo existente, boa hierarquia, contraste AA, foco visível, navegação por teclado, labels, mensagens claras e confirmação para ações destrutivas. Substitua `alert`/`confirm` por toast e diálogos acessíveis.
- Implemente busca, filtros, ordenação, paginação, skeletons, estados vazios, tratamento de falha e retry. Evite listeners em tempo real duplicados e vazamentos ao trocar de rota.
- Todas as mutações relacionadas devem ser atômicas/transacionais ou idempotentes. Exemplo: uma retirada empresarial e sua entrada doméstica vinculada não podem ficar pela metade.
- Segredos nunca podem ir para o bundle do navegador. O legado expõe um `apiSecret` do Cloudinary: não reutilize esse segredo no cliente; uploads e exclusões assinadas devem passar pelo servidor/function. Variáveis públicas e privadas devem ficar em `.env.example`, sem valores reais no repositório.
- Gere regras/controles de acesso da base, índices necessários e trilha de auditoria (`createdAt`, `createdBy`, `updatedAt`, `updatedBy`, e eventos relevantes).

## Arquitetura de navegação

### Área Empresa

- Visão geral
- Clientes
- Compromissos
- Serviços
- Financeiro
- Retiradas/Saques
- Configurações e usuários (somente admin)

### Área Casa

- Visão geral
- Entradas
- Saídas
- Atrasadas
- Excluídas
- Cartões e faturas (pode ser aba de Saídas, desde que facilmente acessível)
- Configurações e usuários (somente admin)

Use rotas reais e deep links. O botão voltar/avançar do navegador deve funcionar. Não mantenha a abordagem legada de buscar páginas HTML e injetá-las com `innerHTML`.

## Área Empresa — funcionalidades

### 1. Visão geral da empresa

Crie um dashboard executivo, sem usar o nome “Dashboard de Movimentações” para o formulário de serviços. Mostre, conforme o período selecionado:

- receita/depósitos recebidos;
- despesas;
- lucro bruto (`depósitos - despesas`);
- descontos;
- lucro líquido (`lucro bruto - descontos`);
- retiradas e saldo disponível;
- serviços por status: concluído, em andamento, aguardando e cancelado;
- recebimentos pendentes e parcelas atrasadas;
- compromissos de hoje e próximos;
- clientes recentes/ativos;
- gráficos de receita, lucro e despesas por mês;
- atalhos para novo cliente, novo serviço, novo compromisso e nova retirada.

Todos os cards devem abrir o relatório/lista correspondente já filtrado.

### 2. Clientes

Crie CRUD completo de clientes com listagem, busca, filtros, ordenação, paginação, detalhes e histórico. Campos novos recomendados: `id`, `type` (`pessoa_fisica`/`pessoa_juridica`), `name`, `companyName`, `document`, `email`, `phone`, `whatsapp`, endereço estruturado, contatos adicionais, observações, tags, status (`ativo`/`inativo`), datas e auditoria.

Mantenha compatibilidade conceitual com os campos atuais do serviço:

- `Customer` = nome do cliente;
- `Business` = empresa;
- `Identification` = CPF/CNPJ ou código.

Um serviço deve preferencialmente referenciar `clientId`, mas deve também manter snapshots/aliases desses três campos para preservar o formato e o histórico legado. Ao criar um serviço para um cliente ainda inexistente, permita criar o cliente sem sair do formulário. Na tela do cliente, mostre serviços, valores, pagamentos, horas trabalhadas, compromissos e observações vinculados.

### 3. Compromissos

Crie agenda em visualizações mês, semana, dia e lista. CRUD com: `id`, `title`, `description`, `startAt`, `endAt`, `allDay`, `timezone`, `location`, `type`, `status`, `priority`, `clientId`, `serviceId`, participantes, lembretes, recorrência, observações e auditoria. Permita filtrar por status, tipo, cliente, serviço e responsável. Inclua compromissos vencidos, de hoje e próximos. Valide fim posterior ao início e conflitos de horário, mas permita salvar conflito após confirmação. Se notificações externas não estiverem disponíveis, deixe lembretes internos funcionais e a camada pronta para integração futura.

### 4. Serviços

Transforme o formulário/lista atualmente existente em um módulo próprio e preserve **todos** os campos legados:

```ts
type LegacyService = {
  Customer: string;
  Business: string;
  Identification: string;
  Description: string;
  Request: string;        // YYYY-MM-DD
  Delivery: string;       // YYYY-MM-DD
  ProcessedDate: string;  // YYYY-MM-DD; recebimento à vista no legado
  Deposit: number;
  Expenses: number;
  PercExpenses: number;
  Profit: number;         // Deposit - Expenses
  Discount: number;
  NetProfit: number;      // Profit - Discount
  paymentMethod: "pix" | "cartao_sem" | "cartao_com";
  installmentCount: number;
  firstInstallmentDate: string;
  Status: "1" | "2" | "3" | "4"; // concluído, em andamento, aguardando, cancelado
  Reason: string | null;  // obrigatório/visível quando Status = "3"
  Observation: string;
  installmentData: null | {
    paymentMethod: "pix" | "cartao_sem" | "cartao_com";
    installmentCount: number;
    firstInstallmentDate: string;
    installments: Array<{
      number: number;
      dueDate: string;
      value: number;
      interest: number;
      finalValue: number;
      status: "pending" | "paid" | "overdue" | "canceled";
      paidDate?: string;
    }>;
    totalInstallmentValue: number;
    totalInterestValue: number;
    totalFinalValue: number;
  };
  workHistory: null | Array<{ date: string; hours: number; description: string }>;
};
```

Além disso, acrescente `id`, `clientId`, responsável, título/código do serviço, anexos, datas/auditoria e status financeiro, sem apagar os campos acima.

Regras obrigatórias:

- Cliente e depósito maior que zero continuam obrigatórios.
- `Profit = Deposit - Expenses` e `NetProfit = Profit - Discount`; despesas em reais e percentual devem permanecer sincronizadas nos dois sentidos.
- Status: `1 Concluído`, `2 Em andamento`, `3 Aguardando`, `4 Cancelado`. Motivo só é aplicável a Aguardando e deve ser removido/nulo nos demais.
- Formas: PIX, cartão sem juros, cartão com juros. Manter seleção de 1 a 12 parcelas.
- Acima de uma parcela, exigir primeira data, gerar vencimentos mensalmente sem deslocamento de timezone, permitir editar data, valor e status de cada parcela e exibir total informado, juros, total final e diferença.
- Preserve por compatibilidade a regra legada de cartão com juros: 2% compostos conforme a posição da parcela (`base * (1 + 0,02)^(n-1)`). Coloque a taxa em configuração, explicite-a na UI e não aplique silenciosamente outra fórmula.
- Preserve o histórico de trabalho com inclusão, edição e exclusão de data, horas (passos de 0,5) e descrição; mostre total de horas.
- Listagem com os filtros atuais: ordenação padrão, data de pagamento, pedido, entrega, cliente; status; pagamentos pendentes; 10 itens por página ou paginação configurável.
- Mantenha a ação “reutilizar dados para novo” sem carregar IDs, pagamentos concluídos ou auditoria do registro original.
- Para parcelas, passe a registrar `paidDate` separadamente de `dueDate`. Relatórios novos devem reconhecer receita pela data efetiva de pagamento. Para registros sem `paidDate`, use `dueDate` como fallback compatível e identifique isso discretamente como dado legado.

### 5. Financeiro da empresa

Reestruture a tela existente sem perder cálculos. Filtros: este mês, mês anterior e período personalizado inclusivo. Mostre entradas, saídas, margens, saldo, comparação com período anterior e detalhamento clicável.

Regras legadas a preservar:

- À vista: considerar `ProcessedDate` no período.
- Parcelado: considerar apenas parcelas `paid`; usar `paidDate` no modelo novo e `dueDate` como fallback legado.
- Ratear `Deposit`, `Expenses`, `Profit`, `Discount` e `NetProfit` proporcionalmente a `installment.finalValue / installmentData.totalFinalValue`.
- Retiradas usam `WithdrawalDate`.
- Saldo final = lucro líquido - retiradas.
- Percentual de despesas = despesas/depósitos; margem bruta = lucro bruto/depósitos; desconto = desconto/lucro bruto; margem líquida = lucro líquido/depósitos.
- A contagem atual trata Em andamento e Aguardando como estoque global e Concluído/Cancelado por `Request` no período. Preserve uma visualização “Critério legado” e ofereça também uma visão consistente “Todos pelo período”, deixando claro o critério.

Inclua relatório por cliente, serviço, status e forma de pagamento, contas a receber, fluxo de caixa, exportação CSV e impressão/PDF. Use uma única biblioteca/função de cálculo compartilhada entre dashboard, Financeiro e Retiradas para evitar totais divergentes.

### 6. Retiradas/Saques

Mantenha período mensal navegável e personalizado, lucro líquido de toda a existência, lucro do mês selecionado, mês anterior, total já sacado, quantidade de saques e saldo disponível.

Campos legados obrigatórios:

```ts
type Withdrawal = {
  WithdrawalDate: string;
  Description: string; // hoje: "Dream Rocket - Alexandre"
  Amount: number;
  Category: "pessoal" | "empresa" | "investimento" | "outros";
  Method: "pix" | "ted" | "dinheiro" | "cartao" | "outro";
  Notes: string;
  entrada_id: string;
  criado_em: string;
  atualizado_em: string;
};
```

No cadastro, deixe categoria, método, descrição e conta/destinatário configuráveis, mantendo os defaults atuais para compatibilidade. Não permita retirada acima do saldo sem confirmação e permissão administrativa. Ao salvar, crie atomicamente a retirada empresarial e uma entrada na Casa vinculada pelo mesmo ID, com título padrão `Dream Rocket - Alexandre`, origem `retirada`, status `recebido`, item `Recebimentos`, quantidade 1 e os mesmos valor/data/observação. Se o usuário não tiver acesso à Casa, a integração ainda deve ser criada pelo backend, sem expor os demais dados domésticos.

## Área Casa — funcionalidades

### 1. Visão geral da casa

Mostre entradas recebidas/pendentes, saídas pagas/pendentes/atrasadas, saldo mensal, próximos vencimentos, total por pagador, cartões/faturas e comparação com mês anterior. Filtros e cards devem levar às listas correspondentes.

### 2. Entradas

Mantenha busca por título/observação, período, navegação por mês, ordenação manual mensal, seleção/desseleção para os resumos, duplicar, editar e excluir.

Campos obrigatórios:

```ts
type HomeIncome = {
  titulo: string;
  data: string;
  status: "pendente" | "recebido" | "dispensado";
  observacao: string;
  origem?: "retirada" | string;
  retirada_id?: string;
  itens_acrescimos: Record<string, IncomeItem>;
  itens_descontos: Record<string, IncomeItem>;
  valor_bruto: number;
  valor_desconto: number;
  valor_liquido: number;
  criado_em: string;
  atualizado_em: string;
};
type IncomeItem = {
  titulo: string;
  qtde: number;
  valor_unitario: number;
  valor_total: number;
  observacao: string;
};
```

Regras: exigir título, data e pelo menos um acréscimo ou desconto; manter quantidade, unitário e total sincronizados; bruto = soma dos acréscimos; desconto = soma dos descontos; líquido = bruto - desconto. Resumos devem distinguir itens selecionados e recebidos.

Mantenha os cálculos configuráveis de **Primícia** e **Dízimo**, com percentual e divisor, valor sobre o líquido recebido e selecionado, configuração por competência e opção “somente este mês” ou “deste mês em diante”. Em vez de materializar somente 120 meses futuros, prefira vigência (`validFrom`/`validTo`) na base nova, mas exponha os campos compatíveis `primicia_perc`, `primicia_divisor`, `primicia_valor`, `dizimo_perc`, `dizimo_divisor`, `dizimo_valor` por competência na camada de compatibilidade.

### 3. Saídas, contas fixas e parceladas

Mantenha navegação por competência, busca, ordem manual mensal e filtros para quitadas, fixas, parceladas, cartões, atrasadas, pagas e pendentes. Mostre totais mensais.

Preserve os campos atuais:

```ts
type HomeExpense = {
  titulo: string;
  data_primeira_parcela: string;
  inicio_mes?: string;
  fim_mes?: string;
  excluida_a_partir_mes?: string | null;
  parcelado: { total: number; pagas: number; saldo: number };
  parcelas_pagas_total: number;
  parcelas: Record<string, {
    numero?: number; vencimento?: string; valor?: number;
    status?: string; paga_data?: string; paga_mes?: string;
    atrasada_mes?: string; atrasada_em?: string;
  }>;
  valor_para_quitar: number;
  valor_quitar_juros: number;
  juros_atraso_valor: number;
  juros_atraso_perc: number;
  valor_mensal: number;
  valor_c_juros: number | null;
  prazo_dia: number;
  pago_data: string;
  pago_por: "" | "eu" | "conjuge" | "ambos" | "outro";
  link_conta: string;
  quitar_juros: number;
  quitar_desconto: number;
  observacao: string;
  historico_mensal: Record<string, unknown>;
  status_mensal: Record<string, unknown>;
  pagamento: { metodo: "direto" | "cartao"; cartao_id: string; cartao_titulo: string };
  alteracoes_mensalidade?: Record<string, unknown>;
  anexos?: Record<string, unknown>;
  atualizado_em: string;
};
```

Regras e ações obrigatórias:

- tipos fixa e parcelada; conta fixa pode valer só naquele mês ou continuar sem fim;
- pagamento direto ou por cartão cadastrado;
- geração e progresso automático das parcelas por mês, saldo e quantidade paga;
- edição inline de valor, juros, valor pago, data paga, pagador, link e observação;
- cálculo sincronizado entre juros em reais e percentual;
- marcar paga, atrasada, dispensar no mês e quitar antecipadamente conta parcelada;
- baixa em massa de parcelas selecionadas por faixa, informando dia e pagador;
- lançar várias parcelas como atrasadas;
- aviso de meses anteriores que continuam pendentes de ação;
- alteração de mensalidade por adição/subtração, com valor, motivo, histórico e escopo “somente mês” ou “mês em diante”; permitir excluir uma alteração e recalcular;
- anexar múltiplas imagens/PDFs por conta e competência, listar, abrir e excluir com segurança;
- exclusão com três escopos: somente mês, mês e futuras, ou todas anteriores e futuras;
- tela de excluídas com origem, escopo, meses, valores e ação restaurar corretamente cada escopo;
- impedir duplicata de mesmo título/tipo na competência inicial;
- datas com dia inexistente no mês devem usar o último dia válido, sem pular competência.

### 4. Cartões e faturas

Cadastro de cartão com `titulo`, `ultimos_digitos`, `vencimento_dia`, `melhor_dia_compra`, `faturas` e auditoria. Nunca armazene número completo, CVV ou senha. Impeça excluir cartão vinculado a contas, salvo após desvinculação guiada.

Para cada competência, calcule lançamentos das contas vinculadas usando data da compra, melhor dia, vencimento, recorrência e parcelas. Preserve na fatura: lançamentos, pendente anterior, juros anterior, total, valor pago, juros atuais e saldo levado ao próximo mês. Permita editar/excluir lançamento pela fatura com reflexo seguro na origem. Ações: salvar pagamento/juros/status, marcar como feita e abandonar fatura. Ao abandonar, criar registro em atrasadas com snapshot dos lançamentos atuais e até 24 meses futuros. Permita posteriormente pagar a fatura atrasada ou devolvê-la para pendente.

### 5. Atrasadas e acordos

Separe visualmente Atrasadas, Quitadas e Pendentes de ação. Busca por título/observação/link/mês; ordenação por título e vencimento; totais de mensalidade e total com juros.

Registro compatível:

```ts
type OverdueExpense = {
  conta_id: string; conta_path: string; origem?: string;
  titulo: string; mes_referencia: string; parcela_numero: number | string;
  prazo: string; data_vencida: string; valor_mensal: number;
  juros_valor: number | string; juros_perc: number | string;
  total?: number; valor_pago_total?: number;
  status: "atrasada" | "paga_atrasada";
  pago_data: string; pago_por: string; link_conta: string; observacao: string;
  criado_em: string;
};
```

Ao pagar, exigir juros informado (aceitar zero), data e pagador; sincronizar conta/parcela/fatura de origem. Permitir devolver para pendente revertendo os estados relacionados.

Mantenha acordo de múltiplas contas atrasadas: seleção, soma original, valor negociado, desconto absoluto e percentual, data, pagador e forma. Distribua o valor negociado proporcionalmente entre as dívidas com ajuste determinístico de centavos na última parcela; marque todas como quitadas, relacione-as a um registro de acordo e preserve valores originais, negociados e desconto para auditoria. A operação deve ser atômica.

## Modelo de dados e isolamento

Use IDs estáveis e relacionamentos explícitos. Uma sugestão de escopo é:

```text
users/{userId}
memberships/{userId}/{workspace}: { role, status }
company/clients
company/appointments
company/services
company/withdrawals
home/incomes
home/incomePositions
home/incomePercentageRules
home/expenses/open/fixed
home/expenses/open/installment
home/expenses/open/overdue
home/expenses/paid/fixed
home/expenses/paid/installment
home/expenses/deleted
home/expensePositions
home/cards
home/overdueAgreements
auditEvents
```

Se usar banco relacional, traduza essa estrutura para tabelas normalizadas. Independentemente do banco, mantenha uma camada de serialização capaz de produzir/aceitar os nomes legados: `login`, `usuarios`, `servicos`, `retiradas`, `contas_casa/entrada`, `contas_casa/entrada_posicao`, `contas_casa/entrada_percentuais`, `contas_casa/saida/abertas/fixas`, `parceladas`, `atrasadas`, `acordos_atrasadas`, `quitadas/fixas`, `quitadas/parceladas`, `excluidas`, `abertas/posicao` e `contas_casa/cartoes`.

Não use caminhos globais sem escopo se houver chance de múltiplas famílias/empresas no futuro. Acrescente `organizationId`/`householdId` ou workspace equivalente. Garanta unicidade e autorização no backend.

## Segurança e qualidade obrigatórias

- Login Google, aprovação administrativa, status ativo/inativo/pendente e RBAC por área.
- Regras de banco por workspace e papel; negar por padrão.
- Upload assinado no servidor, validação de MIME/tamanho, nomes seguros e exclusão autorizada.
- Sanitização/escape de qualquer conteúdo do usuário; nunca interpolar conteúdo não confiável em `innerHTML`.
- Proteção contra dupla submissão; operações idempotentes; botões com estado de envio.
- Soft delete e auditoria nas entidades financeiras; restauração quando prevista.
- Logs de erro úteis sem dados sensíveis.
- Não expor chaves privadas; não copiar as credenciais reais encontradas no legado.
- Criar índices e consultas paginadas no servidor; não baixar toda a base para filtrar no navegador.
- Confirmar ações financeiras importantes com resumo antes/depois.

## Testes mínimos

Implemente testes unitários para cálculos e datas, testes de integração para repositórios/permissões e fluxos end-to-end essenciais. Cubra pelo menos:

1. lucro bruto/líquido e sincronização despesa R$/%;
2. geração de 12 parcelas atravessando dezembro e dias 29/30/31;
3. juros compostos legados de 2%;
4. rateio financeiro proporcional sem perda de centavos;
5. receita por `paidDate` e fallback legado por `dueDate`;
6. conta fixa somente no mês e por tempo indeterminado;
7. exclusão/restauração nos três escopos;
8. atraso, pagamento atrasado e devolução a pendente;
9. acordo com várias dívidas e distribuição do valor negociado;
10. fechamento, pagamento parcial e abandono de fatura;
11. retirada + entrada doméstica criadas atomicamente;
12. isolamento entre Empresa/Casa e negação por papel;
13. usuário Google novo permanecendo pendente;
14. navegação, atualização da página e deep links;
15. responsividade e acessibilidade básica.

## Critérios de aceite

- Nenhuma funcionalidade descrita ou presente no legado pode desaparecer.
- Empresa e Casa têm menus, rotas, permissões e dados separados, com alternador disponível somente para quem possui ambos os acessos.
- Clientes, Compromissos, Serviços e Financeiro da empresa estão completos e relacionados.
- Todos os campos legados listados são persistidos ou representados por adaptador compatível.
- Totais do Dashboard, Financeiro e Retiradas usam a mesma regra e coincidem para o mesmo período.
- O sistema funciona após refresh em qualquer rota, em celular e desktop.
- Não há segredo administrativo no front-end nem usuário desconhecido ativado automaticamente.
- Não há dados mockados na entrega final. Inclua apenas uma seed opcional separada para desenvolvimento.
- Build, lint, typecheck e testes devem passar sem erros.
- Entregue README com configuração, variáveis de ambiente, modelo/regras do banco, execução local, testes, build/deploy e decisões de compatibilidade.

Antes de considerar concluído, faça uma matriz “funcionalidade legada → implementação nova”, execute os testes, corrija os erros encontrados e apresente um resumo objetivo dos arquivos criados, decisões tomadas e qualquer limitação real. Se algum detalhe estiver ambíguo, preserve o comportamento atual e documente a decisão; não simplifique nem descarte a lógica.
