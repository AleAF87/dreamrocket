migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    const levels = new Collection({
      name: 'access_levels', type: 'base',
      listRule: '', viewRule: '',
      createRule: "@request.auth.id != '' && (@request.auth.is_superuser = true || @request.auth.email = 'alexandre.af@live.com')",
      updateRule: "@request.auth.id != '' && (@request.auth.is_superuser = true || @request.auth.email = 'alexandre.af@live.com')",
      deleteRule: null,
      fields: [
        { name: 'level', type: 'number', required: true, min: 0, max: 3 },
        { name: 'title', type: 'text', required: true, max: 80 },
        { name: 'default_permissions', type: 'json', maxSize: 100000 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ], indexes: ['CREATE UNIQUE INDEX idx_access_levels_level ON access_levels (level)'],
    })
    app.save(levels)
    const commonPermissions = { pt_pts: true, legislacao: true }
    const names = ['Superuser', 'Administrador', 'Gerente', 'Assistente']
    for (let level = 0; level <= 3; level++) {
      const record = new Record(levels)
      record.set('level', level); record.set('title', names[level])
      record.set('default_permissions', level === 0 ? { all: true } : commonPermissions)
      app.save(record)
    }

    const requests = new Collection({
      name: 'access_requests', type: 'base',
      listRule: "@request.auth.id != '' && (@request.auth.is_superuser = true || @request.auth.email = 'alexandre.af@live.com')",
      viewRule: "@request.auth.id != '' && (@request.auth.is_superuser = true || @request.auth.email = 'alexandre.af@live.com')",
      createRule: '',
      updateRule: "@request.auth.id != '' && (@request.auth.is_superuser = true || @request.auth.email = 'alexandre.af@live.com')",
      deleteRule: "@request.auth.id != '' && (@request.auth.is_superuser = true || @request.auth.email = 'alexandre.af@live.com')",
      fields: [
        { name: 'name', type: 'text', required: true, min: 2, max: 200 },
        { name: 'email', type: 'email', required: true },
        { name: 'phone', type: 'text', required: true, max: 30 },
        { name: 'document', type: 'text', max: 30 },
        { name: 'company', type: 'text', max: 200 },
        { name: 'job_title', type: 'text', max: 120 },
        { name: 'requested_level', type: 'number', min: 1, max: 3 },
        { name: 'reason', type: 'text', required: true, max: 2000 },
        { name: 'status', type: 'select', required: true, values: ['pending', 'approved', 'rejected'], maxSelect: 1 },
        { name: 'review_notes', type: 'text', max: 2000 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_access_requests_status ON access_requests (status)', 'CREATE INDEX idx_access_requests_email ON access_requests (email)', 'CREATE INDEX idx_access_requests_created ON access_requests (created DESC)'],
    })
    app.save(requests)
    try {
      const superuser = app.findAuthRecordByEmail('_pb_users_auth_', 'alexandre.af@live.com')
      superuser.set('access_level', 0); superuser.set('is_superuser', true); app.save(superuser)
    } catch (_) {}
    const superRule = "@request.auth.id != '' && (@request.auth.is_superuser = true || @request.auth.email = 'alexandre.af@live.com')"
    const adminTargetRule = "@request.auth.access_level = 1 && is_superuser != true && email != 'alexandre.af@live.com'"
    users.listRule = `@request.auth.id != '' && (${superRule.replace("@request.auth.id != '' && ", '')} || @request.auth.access_level = 1 || id = @request.auth.id)`
    users.viewRule = users.listRule
    users.updateRule = `@request.auth.id != '' && (${superRule.replace("@request.auth.id != '' && ", '')} || (${adminTargetRule} && @request.body.is_superuser != true && @request.body.access_level != 0))`
    users.createRule = `@request.auth.id != '' && (${superRule.replace("@request.auth.id != '' && ", '')} || (@request.auth.access_level = 1 && @request.body.is_superuser != true && @request.body.access_level != 0))`
    users.deleteRule = `@request.auth.id != '' && (${superRule.replace("@request.auth.id != '' && ", '')} || ${adminTargetRule})`
    app.save(users)
    app.db().newQuery("UPDATE users SET permissions = '{}' WHERE COALESCE(is_superuser, 0) = 0 AND email != 'alexandre.af@live.com'").execute()
  },
  (app) => {
    try { app.delete(app.findCollectionByNameOrId('access_requests')) } catch (_) {}
    try { app.delete(app.findCollectionByNameOrId('access_levels')) } catch (_) {}
  },
)
