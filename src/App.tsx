import { lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { StoreProvider, useStore } from '@/lib/store'
import { ToastProvider, Button, Card, EmptyState } from '@/components/ui'
import { AppShell } from '@/components/layout'
import { Compass } from 'lucide-react'

const OverviewPage = lazy(() => import('@/pages/Overview').then((module) => ({ default: module.OverviewPage })))
const ClientsPage = lazy(() => import('@/pages/Clients').then((module) => ({ default: module.ClientsPage })))
const ClientDetailPage = lazy(() => import('@/pages/ClientDetail').then((module) => ({ default: module.ClientDetailPage })))
const CustomersPage = lazy(() => import('@/pages/Customers').then((module) => ({ default: module.CustomersPage })))
const CustomerDetailPage = lazy(() => import('@/pages/CustomerDetail').then((module) => ({ default: module.CustomerDetailPage })))
const CampaignsPage = lazy(() => import('@/pages/Campaigns').then((module) => ({ default: module.CampaignsPage })))
const CampaignDetailPage = lazy(() => import('@/pages/CampaignDetail').then((module) => ({ default: module.CampaignDetailPage })))
const IntegrationsPage = lazy(() => import('@/pages/Integrations').then((module) => ({ default: module.IntegrationsPage })))
const SupportPage = lazy(() => import('@/pages/Support').then((module) => ({ default: module.SupportPage })))
const SettingsPage = lazy(() => import('@/pages/Settings').then((module) => ({ default: module.SettingsPage })))

function LandingRedirect() {
  const { state } = useStore()
  const landing = state.settings.workspace.defaultLanding
  return <Navigate to={`/${landing}`} replace />
}

function NotFoundPage() {
  return (
    <Card>
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="That route does not exist in the ORBITDESK demo. Use the sidebar to return to the workspace."
        action={
          <a href="/overview">
            <Button>Back to overview</Button>
          </a>
        }
      />
    </Card>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <ToastProvider>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<LandingRedirect />} />
              <Route path="/overview" element={<OverviewPage />} />
              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/clients/:clientId" element={<ClientDetailPage />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/customers/:customerId" element={<CustomerDetailPage />} />
              <Route path="/campaigns" element={<CampaignsPage />} />
              <Route path="/campaigns/:campaignId" element={<CampaignDetailPage />} />
              <Route path="/integrations" element={<IntegrationsPage />} />
              <Route path="/support" element={<SupportPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ToastProvider>
      </StoreProvider>
    </BrowserRouter>
  )
}
