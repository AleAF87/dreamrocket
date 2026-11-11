migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    if (!users.fields.getByName('active')) {
      users.fields.add(
        new BoolField({
          name: 'active',
          required: false,
        }),
      )
    }

    app.save(users)

    // Inicializa active = true para usuários já existentes que estejam null ou false
    app.db().newQuery('UPDATE users SET active = 1 WHERE active IS NULL OR active = 0').execute()
  },
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    if (users.fields.getByName('active')) {
      users.fields.removeByName('active')
    }
    app.save(users)
  },
)
