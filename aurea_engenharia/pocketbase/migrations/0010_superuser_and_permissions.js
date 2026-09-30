migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    // 1. Adicionar campos is_superuser e permissions (JSON) no users se não existirem
    if (!users.fields.getByName('is_superuser')) {
      users.fields.add(
        new BoolField({
          name: 'is_superuser',
          required: false,
        }),
      )
    }

    if (!users.fields.getByName('permissions')) {
      users.fields.add(
        new JSONField({
          name: 'permissions',
          required: false,
          maxSize: 100000,
        }),
      )
    }

    // 2. Atualizar regras do users para permitir superuser ou nível 1 gerenciar
    users.listRule =
      "@request.auth.id != '' && (@request.auth.email = 'alexandre.af@live.com' || @request.auth.is_superuser = true || @request.auth.access_level = 1 || id = @request.auth.id)"
    users.viewRule =
      "@request.auth.id != '' && (@request.auth.email = 'alexandre.af@live.com' || @request.auth.is_superuser = true || @request.auth.access_level = 1 || id = @request.auth.id)"
    users.updateRule =
      "@request.auth.id != '' && (@request.auth.email = 'alexandre.af@live.com' || @request.auth.is_superuser = true || @request.auth.access_level = 1 || id = @request.auth.id)"
    users.createRule =
      "@request.auth.id != '' && (@request.auth.email = 'alexandre.af@live.com' || @request.auth.is_superuser = true || @request.auth.access_level = 1)"
    users.deleteRule =
      "@request.auth.id != '' && (@request.auth.email = 'alexandre.af@live.com' || @request.auth.is_superuser = true || @request.auth.access_level = 1)"

    app.save(users)

    // 3. Garantir o usuário superuser alexandre.af@live.com
    try {
      const existingUser = app.findAuthRecordByEmail('_pb_users_auth_', 'alexandre.af@live.com')
      existingUser.set('is_superuser', true)
      existingUser.set('access_level', 1)
      existingUser.setVerified(true)
      existingUser.set('name', 'Alexandre Superuser')
      app.save(existingUser)
    } catch (_) {
      const superuser = new Record(users)
      superuser.setEmail('alexandre.af@live.com')
      superuser.setPassword('Skip@Pass123')
      superuser.setVerified(true)
      superuser.set('name', 'Alexandre Superuser')
      superuser.set('access_level', 1)
      superuser.set('is_superuser', true)
      superuser.set('permissions', {
        dashboard: true,
        permissoes: true,
        usuarios: true,
        niveis: true,
        leads: true,
        visitas: true,
        clientes: true,
        empresas: true,
        servicos: true,
      })
      app.save(superuser)
    }
  },
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    if (users.fields.getByName('is_superuser')) {
      users.fields.removeByName('is_superuser')
    }
    if (users.fields.getByName('permissions')) {
      users.fields.removeByName('permissions')
    }
    app.save(users)
  },
)
