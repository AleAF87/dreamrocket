migrate(
  (app) => {
    // 1. Criar collection 'clients' (Pessoa Física Solicitante / Cliente)
    const clients = new Collection({
      name: 'clients',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'name', type: 'text', required: true, min: 2, max: 200 },
        { name: 'cpf', type: 'text', required: true, max: 20 },
        { name: 'rg', type: 'text', max: 30 },
        { name: 'email', type: 'email', required: false },
        { name: 'phone', type: 'text', max: 30 },
        { name: 'whatsapp', type: 'text', max: 30 },
        { name: 'profession', type: 'text', max: 100 },
        // Endereço
        { name: 'cep', type: 'text', max: 15 },
        { name: 'street', type: 'text', max: 200 },
        { name: 'number', type: 'text', max: 30 },
        { name: 'complement', type: 'text', max: 100 },
        { name: 'neighborhood', type: 'text', max: 100 },
        { name: 'city', type: 'text', max: 100 },
        { name: 'state', type: 'text', max: 10 },
        { name: 'notes', type: 'text', max: 3000 },
        { name: 'active', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_clients_name ON clients (name)',
        'CREATE INDEX idx_clients_cpf ON clients (cpf)',
        'CREATE INDEX idx_clients_created ON clients (created DESC)',
      ],
    })
    app.save(clients)

    const clientsCol = app.findCollectionByNameOrId('clients')

    // 2. Criar collection 'companies' (Pessoa Jurídica / Edificação / Empresa)
    const companies = new Collection({
      name: 'companies',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'legal_name', type: 'text', required: true, min: 2, max: 250 },
        { name: 'trade_name', type: 'text', max: 250 },
        { name: 'cnpj', type: 'text', required: true, max: 25 },
        { name: 'state_registration', type: 'text', max: 50 },
        { name: 'municipal_registration', type: 'text', max: 50 },
        { name: 'cnae', type: 'text', max: 100 },
        { name: 'email', type: 'email', required: false },
        { name: 'phone', type: 'text', max: 30 },
        { name: 'whatsapp', type: 'text', max: 30 },
        // Responsável Legal / Vínculo com cliente
        {
          name: 'legal_rep_id',
          type: 'relation',
          collectionId: clientsCol.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        // Vínculo N:N de clientes associados à empresa
        {
          name: 'client_ids',
          type: 'relation',
          collectionId: clientsCol.id,
          cascadeDelete: false,
          maxSelect: 100,
        },
        // Endereço fiscal da empresa
        { name: 'fiscal_cep', type: 'text', max: 15 },
        { name: 'fiscal_street', type: 'text', max: 200 },
        { name: 'fiscal_number', type: 'text', max: 30 },
        { name: 'fiscal_complement', type: 'text', max: 100 },
        { name: 'fiscal_neighborhood', type: 'text', max: 100 },
        { name: 'fiscal_city', type: 'text', max: 100 },
        { name: 'fiscal_state', type: 'text', max: 10 },
        // Endereço da Edificação/Imóvel (se diferir do fiscal)
        { name: 'diff_building_address', type: 'bool' },
        { name: 'building_cep', type: 'text', max: 15 },
        { name: 'building_street', type: 'text', max: 200 },
        { name: 'building_number', type: 'text', max: 30 },
        { name: 'building_complement', type: 'text', max: 100 },
        { name: 'building_neighborhood', type: 'text', max: 100 },
        { name: 'building_city', type: 'text', max: 100 },
        { name: 'building_state', type: 'text', max: 10 },
        { name: 'notes', type: 'text', max: 3000 },
        { name: 'active', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_companies_cnpj ON companies (cnpj)',
        'CREATE INDEX idx_companies_legal_name ON companies (legal_name)',
        'CREATE INDEX idx_companies_trade_name ON companies (trade_name)',
        'CREATE INDEX idx_companies_created ON companies (created DESC)',
      ],
    })
    app.save(companies)

    const companiesCol = app.findCollectionByNameOrId('companies')

    // 3. Criar collection 'alvaras' (Serviços e Alvarás do CBMESP)
    const alvaras = new Collection({
      name: 'alvaras',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        // Identificação e protocolo
        { name: 'process_number', type: 'text', max: 60 },
        { name: 'license_number', type: 'text', max: 60 },
        {
          name: 'service_type',
          type: 'select',
          required: true,
          values: [
            'Novo Alvará (AVCB)',
            'Certificado de Licença (CLCB)',
            'Renovação de Alvará',
            'Retificação / Adequação',
            'Análise Técnica de Projeto (FAT)',
            'Vistoria de Regularização',
          ],
          maxSelect: 1,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: [
            'Em elaboração',
            'Protocolado',
            'Em análise',
            'Pendência técnica',
            'Aprovado',
            'Alvará emitido',
            'Recusado / Indeferido',
          ],
          maxSelect: 1,
        },
        // Datas do processo
        { name: 'entry_date', type: 'date' },
        { name: 'issue_date', type: 'date' },
        { name: 'expiration_date', type: 'date' },
        { name: 'inspection_number', type: 'text', max: 60 },
        // Vínculos N:N essenciais
        {
          name: 'company_id',
          type: 'relation',
          required: true,
          collectionId: companiesCol.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'client_id',
          type: 'relation',
          required: true,
          collectionId: clientsCol.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        // Dados da edificação e segurança contra incêndio CBMESP
        { name: 'building_address', type: 'text', max: 300 },
        { name: 'cbo_code', type: 'text', max: 50 },
        {
          name: 'risk_level',
          type: 'select',
          values: ['Baixo Risco', 'Médio Risco', 'Alto Risco'],
          maxSelect: 1,
        },
        { name: 'built_area', type: 'number', min: 0 },
        { name: 'fire_load', type: 'text', max: 100 },
        { name: 'fixed_population', type: 'number', min: 0, onlyInt: true },
        { name: 'variable_population', type: 'number', min: 0, onlyInt: true },
        // Medidas de segurança exigidas (JSON array de strings)
        { name: 'safety_measures', type: 'json', maxSize: 50000 },
        // Responsável Técnico
        { name: 'tech_responsible_name', type: 'text', max: 150 },
        { name: 'tech_responsible_crea', type: 'text', max: 50 },
        // Valores e financeiro
        { name: 'service_value', type: 'number', min: 0 },
        {
          name: 'payment_method',
          type: 'select',
          values: ['Boleto Bancário', 'PIX', 'Cartão de Crédito', 'Transferência TED', 'Faturado'],
          maxSelect: 1,
        },
        {
          name: 'payment_status',
          type: 'select',
          values: ['Pendente', 'Entrada Paga', 'Pago Integralmente', 'Cancelado'],
          maxSelect: 1,
        },
        // Observações e histórico de andamento (JSON array com data, status, autor, nota)
        { name: 'notes', type: 'text', max: 5000 },
        { name: 'timeline_logs', type: 'json', maxSize: 200000 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_alvaras_company ON alvaras (company_id)',
        'CREATE INDEX idx_alvaras_client ON alvaras (client_id)',
        'CREATE INDEX idx_alvaras_status ON alvaras (status)',
        'CREATE INDEX idx_alvaras_created ON alvaras (created DESC)',
      ],
    })
    app.save(alvaras)

    // 4. Seed de exemplo inicial realista para demonstração imediata
    try {
      const client1 = new Record(clientsCol)
      client1.set('name', 'Carlos Eduardo Silveira')
      client1.set('cpf', '123.456.789-00')
      client1.set('rg', '28.192.401-X')
      client1.set('email', 'carlos.silveira@gestaoimoveis.com.br')
      client1.set('phone', '(11) 3456-7890')
      client1.set('whatsapp', '(11) 98765-4321')
      client1.set('profession', 'Administrador Predial')
      client1.set('cep', '01310-100')
      client1.set('street', 'Avenida Paulista')
      client1.set('number', '1500')
      client1.set('complement', 'Conjunto 81')
      client1.set('neighborhood', 'Bela Vista')
      client1.set('city', 'São Paulo')
      client1.set('state', 'SP')
      client1.set('notes', 'Solicitante e procurador de condomínios corporativos.')
      client1.set('active', true)
      app.save(client1)

      const client2 = new Record(clientsCol)
      client2.set('name', 'Mariana Albuquerque Ramos')
      client2.set('cpf', '987.654.321-99')
      client2.set('rg', '35.402.190-2')
      client2.set('email', 'mariana.ramos@logisticaexpress.com.br')
      client2.set('phone', '(11) 2233-4455')
      client2.set('whatsapp', '(11) 99123-8877')
      client2.set('profession', 'Diretora de Operações')
      client2.set('cep', '04538-133')
      client2.set('street', 'Rua Funchal')
      client2.set('number', '418')
      client2.set('neighborhood', 'Vila Olímpia')
      client2.set('city', 'São Paulo')
      client2.set('state', 'SP')
      client2.set('notes', 'Responsável pelo galpão e escritório administrativo.')
      client2.set('active', true)
      app.save(client2)

      const company1 = new Record(companiesCol)
      company1.set('legal_name', 'TechTower Centro Empresarial Ltda')
      company1.set('trade_name', 'Edifício TechTower Paulista')
      company1.set('cnpj', '12.345.678/0001-90')
      company1.set('state_registration', '112.445.670.119')
      company1.set('cnae', '6822-6/00 - Gestão e administração da propriedade imobiliária')
      company1.set('email', 'contato@techtower.com.br')
      company1.set('phone', '(11) 3100-2000')
      company1.set('legal_rep_id', client1.id)
      company1.set('client_ids', [client1.id])
      company1.set('fiscal_cep', '01310-100')
      company1.set('fiscal_street', 'Avenida Paulista')
      company1.set('fiscal_number', '1500')
      company1.set('fiscal_neighborhood', 'Bela Vista')
      company1.set('fiscal_city', 'São Paulo')
      company1.set('fiscal_state', 'SP')
      company1.set('diff_building_address', false)
      company1.set('notes', 'Edificação corporativa de 18 pavimentos com 2 subsolos.')
      company1.set('active', true)
      app.save(company1)

      const company2 = new Record(companiesCol)
      company2.set('legal_name', 'LogExpress Distribuição & Logística S/A')
      company2.set('trade_name', 'Galpão LogExpress Anhanguera')
      company2.set('cnpj', '23.456.789/0001-01')
      company2.set('state_registration', '223.556.781.220')
      company2.set('cnae', '5211-7/99 - Depósitos de mercadorias para terceiros')
      company2.set('email', 'operacoes@logexpress.com.br')
      company2.set('phone', '(11) 4000-5000')
      company2.set('legal_rep_id', client2.id)
      company2.set('client_ids', [client2.id, client1.id]) // Demonstração do solicitante dando entrada para mais de uma empresa
      company2.set('fiscal_cep', '04538-133')
      company2.set('fiscal_street', 'Rua Funchal')
      company2.set('fiscal_number', '418')
      company2.set('fiscal_neighborhood', 'Vila Olímpia')
      company2.set('fiscal_city', 'São Paulo')
      company2.set('fiscal_state', 'SP')
      company2.set('diff_building_address', true)
      company2.set('building_cep', '05275-000')
      company2.set('building_street', 'Rodovia Anhanguera')
      company2.set('building_number', 'Km 26')
      company2.set('building_neighborhood', 'Perus')
      company2.set('building_city', 'São Paulo')
      company2.set('building_state', 'SP')
      company2.set('notes', 'Galpão logístico industrial com armazenamento em porta-paletes.')
      company2.set('active', true)
      app.save(company2)

      const alvarasCol = app.findCollectionByNameOrId('alvaras')
      const alvara1 = new Record(alvarasCol)
      alvara1.set('process_number', '2026/049182-CBMESP')
      alvara1.set('license_number', 'AVCB-SP-2026-08192')
      alvara1.set('service_type', 'Renovação de Alvará')
      alvara1.set('status', 'Em análise')
      alvara1.set('entry_date', '2026-02-15')
      alvara1.set('inspection_number', 'VIST-2026-9912')
      alvara1.set('company_id', company1.id)
      alvara1.set('client_id', client1.id)
      alvara1.set('building_address', 'Avenida Paulista, 1500 - Bela Vista, São Paulo - SP')
      alvara1.set('cbo_code', 'D-1 (Escritórios / Serviços Profissionais)')
      alvara1.set('risk_level', 'Médio Risco')
      alvara1.set('built_area', 14250.8)
      alvara1.set('fire_load', '300 MJ/m²')
      alvara1.set('fixed_population', 850)
      alvara1.set('variable_population', 250)
      alvara1.set('safety_measures', [
        'Extintores de Incêndio',
        'Sistema de Hidrantes e Mangotinhos',
        'Iluminação de Emergência',
        'Sinalização de Emergência',
        'Alarme de Incêndio',
        'Detecção de Fumaça',
        'Brigada de Incêndio',
        'Pressurização de Escadas',
      ])
      alvara1.set('tech_responsible_name', 'Eng. César Tadeu da Silva')
      alvara1.set('tech_responsible_crea', 'CREA-SP 5061928371')
      alvara1.set('service_value', 12500)
      alvara1.set('payment_method', 'PIX')
      alvara1.set('payment_status', 'Entrada Paga')
      alvara1.set(
        'notes',
        'Protocolado via Via Fácil Bombeiros. Aguardando agendamento de vistoria técnica do 1º GBM.',
      )
      alvara1.set('timeline_logs', [
        {
          date: '2026-02-10T10:00:00.000Z',
          status: 'Em elaboração',
          description: 'Coleta de plantas e levantamento técnico da edificação.',
          author: 'Eng. César Tadeu',
        },
        {
          date: '2026-02-15T14:30:00.000Z',
          status: 'Protocolado',
          description: 'Documentação inserida no sistema Via Fácil Bombeiros SP.',
          author: 'Eng. César Tadeu',
        },
        {
          date: '2026-02-20T09:15:00.000Z',
          status: 'Em análise',
          description: 'Processo distribuído para análise do corpo técnico do CBMESP.',
          author: 'CBMESP',
        },
      ])
      app.save(alvara1)
    } catch (seedErr) {
      console.log('Aviso ao semear dados de alvaras/empresas/clientes:', seedErr)
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('alvaras'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('companies'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('clients'))
    } catch (_) {}
  },
)
