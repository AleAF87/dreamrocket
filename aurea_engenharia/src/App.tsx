import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom'
import Index from '@/pages/Index'
import NotFound from '@/pages/NotFound'
import { AdminLogin } from '@/pages/admin/AdminLogin'
import { AdminPasswordReset } from '@/pages/admin/AdminPasswordReset'
import { AdminDashboard } from '@/pages/admin/AdminDashboard'
import { AdminVisits } from '@/pages/admin/AdminVisits'
import { AdminLeads } from '@/pages/admin/AdminLeads'
import { AdminLevels } from '@/pages/admin/AdminLevels'
import { AdminPermissions } from '@/pages/admin/AdminPermissions'
import { AdminUsers } from '@/pages/admin/AdminUsers'
import { AdminClients } from '@/pages/admin/AdminClients'
import { AdminCompanies } from '@/pages/admin/AdminCompanies'
import { AdminAlvaras } from '@/pages/admin/AdminAlvaras'
import { AdminPtPts } from '@/pages/admin/AdminPtPts'
import { AdminPtPtsList } from '@/pages/admin/AdminPtPtsList'
import { AdminLegislation } from '@/pages/admin/AdminLegislation'
import { ProtectedRoute } from '@/components/admin/ProtectedRoute'
import { Toaster } from '@/components/ui/toaster'

function PublicIndexRoute() {
  const [params] = useSearchParams()
  // A raiz sempre é atendida pelo host. Isso evita 404 em provedores que não
  // fazem fallback de SPA para caminhos como /reset-password.
  return params.get('token') ? <AdminPasswordReset /> : <Index />
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        {/* Landing Page Principal Pública */}
        <Route path="/" element={<PublicIndexRoute />} />

        {/* Rotas Administrativas */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/redefinir-senha" element={<AdminPasswordReset />} />
        {/* Compatibilidade com o caminho padrão usado por provedores PocketBase/Skip. */}
        <Route path="/reset-password" element={<AdminPasswordReset />} />

        {/* Painel Geral Administrativo */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute moduleKey="dashboard">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Módulo de Gestão: Clientes */}
        <Route
          path="/admin/clientes"
          element={
            <ProtectedRoute moduleKey="clientes">
              <AdminClients />
            </ProtectedRoute>
          }
        />

        {/* Módulo de Gestão: Empresas */}
        <Route
          path="/admin/empresas"
          element={
            <ProtectedRoute moduleKey="empresas">
              <AdminCompanies />
            </ProtectedRoute>
          }
        />

        {/* Módulo de Gestão: Serviços de Alvará CBMESP */}
        <Route
          path="/admin/servicos"
          element={
            <ProtectedRoute moduleKey="servicos">
              <AdminAlvaras />
            </ProtectedRoute>
          }
        />

        {/* Solicitações / Leads */}
        <Route
          path="/admin/leads"
          element={
            <ProtectedRoute moduleKey="leads">
              <AdminLeads />
            </ProtectedRoute>
          }
        />

        {/* Ferramenta Registro de Visitas */}
        <Route
          path="/admin/visitas"
          element={
            <ProtectedRoute moduleKey="visitas">
              <AdminVisits />
            </ProtectedRoute>
          }
        />

        {/* Gestão de Níveis de Acesso */}
        <Route
          path="/admin/niveis"
          element={
            <ProtectedRoute moduleKey="niveis">
              <AdminLevels />
            </ProtectedRoute>
          }
        />

        {/* Cadastro de Usuários da Área Restrita */}
        <Route
          path="/admin/usuarios"
          element={
            <ProtectedRoute moduleKey="usuarios">
              <AdminUsers />
            </ProtectedRoute>
          }
        />

        {/* Gestão de Permissões por Página (Exclusivo Superuser) */}
        <Route
          path="/admin/permissoes"
          element={
            <ProtectedRoute moduleKey="permissoes" superuserOnly>
              <AdminPermissions />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/pt-pts"
          element={
            <ProtectedRoute moduleKey="pt_pts">
              <AdminPtPts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/pt-pts/cadastros"
          element={
            <ProtectedRoute moduleKey="pt_pts">
              <AdminPtPtsList />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/legislacao"
          element={
            <ProtectedRoute moduleKey="legislacao">
              <AdminLegislation />
            </ProtectedRoute>
          }
        />

        {/* 404 Not Found */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  )
}
