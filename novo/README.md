# Central de Empresas

Aplicação React + TypeScript + Vite que será publicada temporariamente em `novo.html` dentro de `dreamrocketadm.netlify.app`.

## Desenvolvimento

```powershell
npx vite --host=0.0.0.0 --port=8081 --strictPort
```

Abra `http://127.0.0.1:8081/novo.html`. As rotas são mantidas no hash para funcionarem tanto em `novo.html` quanto, futuramente, em `index.html`:

- `#/empresa/bellagi`
- `#/empresa/dreamrocket`
- `#/empresa/geracao-3dmais`
- `#/casa`
- `#/casa/mesada`

## Dados

O frontend ainda usa dados de demonstração. A etapa seguinte integrará Firebase Authentication e Realtime Database; imagens ficarão no Cloudinary. Leia a documentação em `../docs/` antes de alterar a estrutura de dados ou as regras de acesso.
