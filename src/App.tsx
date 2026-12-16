import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
} from 'react-router-dom'
import { TooltipProvider } from '@/components/ui/tooltip'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'
import { ContentFilteringProvider } from '@/store/ContentFilteringContext'
import { ApplicationManagementProvider } from '@/store/ApplicationManagementContext'
import { AppShell } from '@/components/layout/AppShell'
import { Placeholder } from '@/pages/Placeholder'
import { ApplicationManagement } from '@/pages/applicationManagement/ApplicationManagement'
import { WindowsPoliciesList } from '@/pages/windowsPolicy/WindowsPoliciesList'
import { WindowsPolicyWizard } from '@/pages/windowsPolicy/WindowsPolicyWizard'
import { WindowsPolicyDetail } from '@/pages/windowsPolicy/WindowsPolicyDetail'
import { WindowsPolicyProvider } from '@/store/WindowsPolicyContext'
import { Dashboard } from '@/pages/v2/Dashboard'
import { SourcesCatalog } from '@/pages/v2/SourcesCatalog'
import { ProviderDetail } from '@/pages/v2/ProviderDetail'
import { ConfigureWizard } from '@/pages/v2/ConfigureWizard'
import { PoliciesList } from '@/pages/v2/PoliciesList'
import { PolicyDetail } from '@/pages/v2/PolicyDetail'
import { ScanJobs } from '@/pages/v2/ScanJobs'
import { Results } from '@/pages/v2/Results'
import { ClassificationList } from '@/pages/contentFiltering/ClassificationList'
import { RuleDictionaryList } from '@/pages/contentFiltering/RuleDictionaryList'
import { AppLibrary } from '@/pages/apps/AppLibrary'
import { AppSetupPage } from '@/pages/apps/AppSetupPage'
import { CategoriesPage } from '@/pages/apps/CategoriesPage'
import { AppLibraryProvider } from '@/store/AppLibraryContext'
import { ProfilesProvider } from '@/store/ProfilesContext'
import { ProfilesList } from '@/pages/profiles/ProfilesList'
import { ConfigProfileRoute } from '@/pages/profiles/ConfigProfileRoute'
import { DevicesList } from '@/pages/devices/DevicesList'
import { GettingStarted } from '@/pages/gettingStarted/GettingStarted'
import { DeviceDetail } from '@/pages/devices/DeviceDetail'
import { DeviceActivityPage } from '@/pages/devices/DeviceActivityPage'
import { Home } from '@/pages/home/Home'
import { AllPolicies } from '@/pages/policies/AllPolicies'
import { CreatePolicy } from '@/pages/policies/CreatePolicy'
import { CloudAppsOverview } from '@/pages/cloudApps/CloudAppsOverview'
import { IncidentsInbox } from '@/pages/incidents/IncidentsInbox'

const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/home" replace /> },
      { path: 'home', element: <Home /> },
      { path: 'policies', element: <AllPolicies />, handle: { wide: true } },
      { path: 'policies/new', element: <CreatePolicy /> },
      { path: 'cloud-apps', element: <CloudAppsOverview />, handle: { wide: true } },
      { path: 'incidents', element: <IncidentsInbox />, handle: { wide: true } },
      {
        path: 'data-discovery',
        children: [
          { index: true, element: <Dashboard /> },
          { path: 'sources', element: <SourcesCatalog /> },
          { path: 'sources/:provider', element: <ProviderDetail /> },
          { path: 'sources/:provider/configure', element: <ConfigureWizard /> },
          { path: 'policies', element: <PoliciesList /> },
          { path: 'policies/new', element: <PoliciesList /> },
          { path: 'policies/:policyId', element: <PolicyDetail /> },
          { path: 'scans', element: <ScanJobs /> },
          { path: 'results', element: <Results /> },
        ],
      },
      {
        path: 'content-filtering',
        children: [
          { index: true, element: <Navigate to="classification" replace /> },
          { path: 'classification', element: <ClassificationList /> },
          { path: 'rule-dictionary', element: <RuleDictionaryList /> },
        ],
      },
      {
        path: 'application-management',
        children: [
          { index: true, element: <ApplicationManagement /> },
          // Old address of the policies page; drawers still link here.
          { path: 'policies', element: <Navigate to="/mdm/windows/policies" replace /> },
        ],
      },
      { path: 'mdm/windows/policies', element: <WindowsPoliciesList /> },
      { path: 'mdm/windows/policies/new', element: <WindowsPolicyWizard />, handle: { wide: true } },
      { path: 'mdm/windows/policies/:policyId', element: <WindowsPolicyDetail /> },
      { path: 'mdm/apple/profiles', element: <ProfilesList /> },
      { path: 'mdm/apple/profiles/new', element: <ConfigProfileRoute />, handle: { wide: true } },
      { path: 'mdm/apple/profiles/:profileId', element: <ConfigProfileRoute />, handle: { wide: true } },
      { path: 'mdm/apple/app-library', element: <AppLibrary /> },
      { path: 'mdm/apple/app-library/:appId', element: <AppSetupPage /> },
      { path: 'mdm/categories', element: <CategoriesPage /> },
      // `wide` lets a page use the whole window instead of the 1280px reading width.
      { path: 'getting-started', element: <GettingStarted /> },
      { path: 'devices', element: <DevicesList />, handle: { wide: true } },
      { path: 'devices/activity', element: <DeviceActivityPage />, handle: { wide: true } },
      { path: 'devices/:deviceId', element: <DeviceDetail />, handle: { wide: true } },
      { path: 'module/:slug', element: <Placeholder /> },
      { path: '*', element: <Navigate to="/data-discovery" replace /> },
    ],
  },
])

export default function App() {
  return (
    <DataDiscoveryProvider>
      <ContentFilteringProvider>
        <ApplicationManagementProvider>
          <AppLibraryProvider>
            <WindowsPolicyProvider>
              <ProfilesProvider>
                <TooltipProvider delayDuration={200}>
                  <RouterProvider router={router} />
                </TooltipProvider>
              </ProfilesProvider>
            </WindowsPolicyProvider>
          </AppLibraryProvider>
        </ApplicationManagementProvider>
      </ContentFilteringProvider>
    </DataDiscoveryProvider>
  )
}
