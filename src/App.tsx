import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
  type RouteObject,
} from 'react-router-dom'
import { ConsoleNavigate, RootRedirect } from '@/proposed/shell/redirects'
import { ProposedShell } from '@/proposed/shell/ProposedShell'
import { proposedRoutes } from '@/proposed/routes'
import { TooltipProvider } from '@/components/ui/tooltip'
import { DataDiscoveryProvider } from '@/store/DataDiscoveryContext'
import { ContentFilteringProvider } from '@/store/ContentFilteringContext'
import { ApplicationManagementProvider } from '@/store/ApplicationManagementContext'
import { AppShell } from '@/components/layout/AppShell'
import { PrototypeLayer } from '@/components/prototype/PrototypePanel'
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
import { Automations } from '@/pages/policies/Automations'
import { Enrollment } from '@/pages/devices/Enrollment'
import { Welcome } from '@/pages/onboarding/Welcome'
import { SignIn } from './pages/signIn/SignIn'
import { GuidedSetup } from '@/pages/onboarding/GuidedSetup'
import { SignedOut } from '@/pages/onboarding/SignedOut'
import { ReportLibrary } from '@/pages/reports/ReportLibrary'
import { ReportView } from '@/pages/reports/ReportView'
import { ScheduledReports } from '@/pages/reports/ScheduledReports'
import { ScheduleReport } from '@/pages/reports/ScheduleReport'
import { AuditLog } from '@/pages/reports/AuditLog'
import { Quarantine } from '@/pages/incidents/Quarantine'
import { EventExplorer } from '@/pages/incidents/EventExplorer'
import { DeviceGroups } from '@/pages/devices/DeviceGroups'
import { CreateDeviceGroup } from '@/pages/devices/CreateDeviceGroup'
import { Patches } from '@/pages/devices/Patches'
import { Users } from '@/pages/people/Users'
import { UserGroups } from '@/pages/people/UserGroups'
import { DirectorySources } from '@/pages/people/DirectorySources'
import { Organization } from '@/pages/settings/Organization'
import { AdminsRoles } from '@/pages/settings/AdminsRoles'
import { Integrations } from '@/pages/settings/Integrations'
import { AgentDeployment } from '@/pages/settings/AgentDeployment'
import { CreateAutomation } from '@/pages/policies/CreateAutomation'
import { CloudAppsOverview } from '@/pages/cloudApps/CloudAppsOverview'
import { IncidentsInbox } from '@/pages/incidents/IncidentsInbox'

/** Pages both consoles draw. Proposed mounts the same pages under /p. */
const sharedRoutes = (): RouteObject[] => [
  { path: 'home', element: <Home /> },
  { path: 'policies', element: <AllPolicies />, handle: { wide: true } },
  { path: 'policies/new', element: <CreatePolicy /> },
  { path: 'policies/automations', element: <Automations />, handle: { wide: true } },
  { path: 'policies/automations/new', element: <CreateAutomation /> },
  { path: 'cloud-apps', element: <CloudAppsOverview />, handle: { wide: true } },
  { path: 'incidents', element: <IncidentsInbox />, handle: { wide: true } },
  { path: 'incidents/quarantine', element: <Quarantine />, handle: { wide: true } },
  { path: 'incidents/events', element: <EventExplorer />, handle: { wide: true } },
  { path: 'reports', element: <ReportLibrary /> },
  { path: 'reports/scheduled', element: <ScheduledReports />, handle: { wide: true } },
  { path: 'reports/scheduled/new', element: <ScheduleReport /> },
  { path: 'reports/audit', element: <AuditLog />, handle: { wide: true } },
  { path: 'reports/:reportId', element: <ReportView /> },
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
      { path: 'policies', element: <ConsoleNavigate to="/mdm/windows/policies" /> },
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
  { path: 'devices/enroll', element: <Enrollment />, handle: { wide: true } },
  { path: 'devices/groups', element: <DeviceGroups />, handle: { wide: true } },
  { path: 'devices/groups/new', element: <CreateDeviceGroup /> },
  { path: 'devices/patches', element: <Patches />, handle: { wide: true } },
  { path: 'people/users', element: <Users />, handle: { wide: true } },
  { path: 'people/groups', element: <UserGroups /> },
  { path: 'people/directory', element: <DirectorySources /> },
  { path: 'settings/organization', element: <Organization /> },
  { path: 'settings/admins', element: <AdminsRoles /> },
  { path: 'settings/integrations', element: <Integrations />, handle: { wide: true } },
  { path: 'settings/agent', element: <AgentDeployment /> },
  { path: 'devices/:deviceId', element: <DeviceDetail />, handle: { wide: true } },
]

const router = createBrowserRouter([{
  // Prototype settings float above every screen (see PrototypePanel).
  element: <PrototypeLayer />,
  children: [
  // First-time onboarding runs full screen, outside the app shell.
  { path: 'sign-in', element: <SignIn /> },
  { path: 'welcome', element: <Welcome /> },
  { path: 'welcome/setup', element: <GuidedSetup /> },
  { path: 'signed-out', element: <SignedOut /> },
  {
    element: <AppShell />,
    children: [
      { index: true, element: <RootRedirect /> },
      ...sharedRoutes(),
      { path: 'module/:slug', element: <Placeholder /> },
    ],
  },
  {
    path: 'p',
    element: <ProposedShell />,
    children: proposedRoutes(sharedRoutes()),
  },
  { path: '*', element: <Navigate to="/home" replace /> },
]}])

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
