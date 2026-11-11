migrate(
  (app) => {
    const assessments = new Collection({
      name: 'pt_pts_assessments',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'title', type: 'text', max: 250 },
        { name: 'process_type', type: 'select', values: ['PT', 'PTS'], maxSelect: 1 },
        { name: 'license_type', type: 'select', values: ['AVCB', 'CLCB'], maxSelect: 1 },
        { name: 'request_type', type: 'select', values: ['Primeira regularização', 'Renovação', 'Alteração', 'Ampliação', 'Mudança de ocupação', 'Atualização de projeto'], maxSelect: 1 },
        { name: 'decree_reference', type: 'text', max: 150 },
        { name: 'built_area', type: 'number' },
        { name: 'building_height', type: 'number' },
        { name: 'total_floors', type: 'number' },
        { name: 'max_population', type: 'number' },
        { name: 'building_address', type: 'text', max: 500 },
        { name: 'location', type: 'text', max: 250 },
        { name: 'owner_name', type: 'text', max: 250 },
        { name: 'owner_document', type: 'text', max: 30 },
        { name: 'use_responsible', type: 'text', max: 250 },
        { name: 'activity_cnae', type: 'text', max: 250 },
        { name: 'technical_responsible', type: 'text', max: 250 },
        { name: 'professional_registration', type: 'text', max: 250 },
        { name: 'main_occupancy', type: 'text', max: 250 },
        { name: 'fire_load', type: 'number' },
        { name: 'has_basement', type: 'bool' },
        { name: 'has_group_f', type: 'bool' },
        { name: 'has_specific_risks', type: 'bool' },
        { name: 'has_complex_measures', type: 'bool' },
        { name: 'preliminary_result', type: 'text', max: 100 },
        { name: 'notes', type: 'text', max: 5000 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_pt_pts_title ON pt_pts_assessments (title)',
        'CREATE INDEX idx_pt_pts_process_type ON pt_pts_assessments (process_type)',
        'CREATE INDEX idx_pt_pts_created ON pt_pts_assessments (created DESC)',
      ],
    })
    app.save(assessments)
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('pt_pts_assessments'))
    } catch (_) {}
  },
)
