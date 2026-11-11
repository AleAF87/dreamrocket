# Arquitetura de dados — proposta Firebase + Cloudinary

> Status: proposta aprovada para orientar a implementação. Nenhum dado de produção foi criado ou migrado nesta fase.

## Serviços

- **Firebase Authentication:** login e identidade do usuário.
- **Firebase Realtime Database:** dados administrativos e índices de consulta.
- **Cloudinary:** logos, fotos, comprovantes e anexos; o banco armazena somente metadados e IDs/URLs derivados.
- **Netlify:** publicação do frontend estático.

## Princípios

1. Clientes são globais e possuem um identificador canônico (`clienteId`).
2. Serviços, financeiro, configurações e anexos operacionais pertencem a uma empresa (`empresaId`).
3. O histórico global de um cliente é permitido apenas a perfis com acesso a cada empresa envolvida.
4. Não usar listeners no nó raiz. Cada tela observa somente o menor caminho necessário e remove o listener quando desmontada.
5. Índices guardam apenas campos necessários para uma lista. Detalhes são consultados sob demanda.
6. Atualizações relacionadas usam `update()` multipath para evitar registros inconsistentes.

## Estrutura inicial

```text
usuarios/{uid}
  nome, email, perfilGlobal, empresas/{empresaId}: papel

empresas/{empresaId}
  nome, status, configuracoes

configuracoesEmpresa/bellagi/tiposAplicacao/{tipoId}
  nome, fornecedor, arquivado, valoresPorArea/{areaId}, capacidadesPorArea/{areaId}, criadoEm

clientes/{clienteId}
  nome, cpfCnpj, telefone, email, empresaOrigem, criadoEm

relacoesClienteEmpresa/{empresaId}/{clienteId}
  desde, status, observacaoInterna

servicos/{empresaId}/{servicoId}
  clienteId, titulo, status, valores, datas, anexos,
  quantidadeUniformes, custosTerceirosAplicacoes

indiceServicosCliente/{clienteId}/{empresaId}/{servicoId}
  data, status, titulo, valorResumo

indiceServicosEmpresa/{empresaId}/{servicoId}
  clienteId, clienteNome, data, status, valorResumo

painel/{empresaId}/{yyyy-mm}
  receita, aReceber, quantidadeServicosAbertos, atualizadoEm

casa/
  contas, entradas, saidas, mesada
```

Os IDs de empresa são fixos: `bellagi`, `dreamrocket` e `geracao-3dmais`.

## Leitura eficiente

- Dashboard: observar somente `painel/{empresaId}/{yyyy-mm}`.
- Lista de serviços: consultar `indiceServicosEmpresa/{empresaId}` com ordenação, limite e paginação.
- Cliente: carregar `clientes/{clienteId}` e apenas o índice desse cliente; detalhes de serviço vêm sob demanda.
- Busca: usar um índice reduzido de cliente e evitar ouvir a base inteira.
- Configuração BellaGi: observar apenas `configuracoesEmpresa/bellagi/tiposAplicacao`; os valores são opcionais e não devem gerar atualizações no painel financeiro.

## Imagens e documentos

1. O navegador reduz imagens antes do envio (formato WebP/JPEG, maior dimensão 1600 px e limite inicial de 2 MB).
2. O Cloudinary recebe uma pasta por empresa e tipo de arquivo, por exemplo `bellagi/servicos/{servicoId}`.
3. O RTDB salva `publicId`, `secureUrl`, tamanho, tipo, data e o usuário que enviou.
4. Documentos privados não terão URL pública permanente; o padrão de entrega deverá ser definido antes da primeira tela de anexos.

## Segurança a implementar antes de dados reais

- Firebase Rules devem verificar autenticação, empresa solicitada e papel do usuário.
- Um usuário com acesso só à BellaGi não pode ler nem inferir caminhos DreamRocket ou Geração 3DMais.
- O perfil administrador geral pode acessar todas as empresas.
- Operações sensíveis (permissões, exclusões em massa e consolidações financeiras) devem ser restritas e auditáveis.
- As chaves administrativas ficam exclusivamente em ambiente de servidor; nunca no frontend.

## Migração

O sistema legado permanece intacto até uma migração planejada. Antes de importar dados:

1. Exportar e validar backup do Realtime Database atual.
2. Mapear cada serviço para `empresaId` e cada cliente para um `clienteId` canônico.
3. Executar importação de teste em ambiente separado.
4. Conferir totais financeiros, anexos e permissões.
5. Só então habilitar escrita no novo sistema.
