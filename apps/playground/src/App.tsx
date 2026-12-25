import {
  AdminShell,
  type AdminNavItem,
  AppTile,
  Badge,
  Button,
  CatalogBadge,
  Checkbox,
  CodeBlock,
  type ColumnDef,
  Combobox,
  ConfirmAction,
  ConnectionBanner,
  CopyButton,
  DataTable,
  DataTableColumnHeader,
  FilterSelect,
  DateRangePicker,
  type DateRangeValue,
  DescriptionList,
  DetailSheet,
  EditorialSection,
  EmptyState,
  ErrorBoundary,
  ErrorState,
  FormDialog,
  FormField,
  Input,
  InsetList,
  LoadingButton,
  LocaleSwitcher,
  LogViewer,
  type LogEntry,
  MetricStrip,
  Notice,
  PageHeader,
  PageSkeleton,
  type PageSkeletonVariant,
  Panel,
  PasswordInput,
  Popover,
  PopoverContent,
  PopoverTrigger,
  QuotaBar,
  RadioGroup,
  RadioGroupItem,
  Row,
  RowIcon,
  SecretDialog,
  type SecretReveal,
  SegmentedControl,
  ShellSkeleton,
  SignInScreen,
  Sparkline,
  Squircle,
  StatusDot,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  ThemeMenuGroup,
  ThemeSwitcher,
  Toaster,
  toast,
  toastUndo,
  useTheme,
} from '@x0c/ui'
import {
  Activity,
  Inbox,
  KeyRound,
  Layers,
  Monitor,
  Moon,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'

const NAV: AdminNavItem[] = [
  { id: 'overview', label: 'Overview', icon: Activity, section: 'Workspace' },
  { id: 'patterns', label: 'Patterns & Data', icon: SlidersHorizontal, section: 'Workspace' },
  { id: 'placeholders', label: 'Placeholders', icon: Layers, section: 'Workspace' },
  { id: 'auth', label: 'Auth & Forms', icon: ShieldCheck, section: 'Security' },
]

const STATUS_CATALOG = [
  { code: 'active', label: 'Active', color: '#16794c' },
  { code: 'degraded', label: 'Degraded', color: '#a85d08' },
  { code: 'disabled', label: 'Disabled', color: '#666662' },
] as const

interface SampleRow {
  id: string
  name: string
  status: string
  endpoints: number
}

const SAMPLE_ROWS: SampleRow[] = Array.from({ length: 14 }, (_, idx) => ({
  id: `tenant-${idx + 1}`,
  name: idx === 0 ? 'acme-api' : idx === 1 ? 'billing-svc' : idx === 2 ? 'search-core' : `service-${idx + 1}`,
  status: idx % 4 === 3 ? 'disabled' : idx % 5 === 2 ? 'degraded' : 'active',
  endpoints: (idx + 1) * 3,
}))

const COMBOBOX_OPTIONS = [
  { value: 'hongkong', label: 'Hong Kong', description: 'hk-edge-01 · 18ms' },
  { value: 'seoul', label: 'Seoul', description: 'kr-edge-02 · 32ms' },
  { value: 'tokyo', label: 'Tokyo', description: 'jp-edge-03 · 41ms' },
  { value: 'oregon', label: 'Oregon', description: 'us-west-01 · 128ms' },
] as const

const SAMPLE_LOGS: LogEntry[] = [
  { id: '1', timestamp: '10:15:01', level: 'info', source: 'gateway', message: 'Connected to upstream pool (3 nodes)' },
  { id: '2', timestamp: '10:15:04', level: 'debug', source: 'auth', message: 'JWKS cache hit (ttl=295s)' },
  { id: '3', timestamp: '10:15:09', level: 'warn', source: 'billing', message: 'Webhook retry #2 scheduled in 15s' },
  { id: '4', timestamp: '10:15:12', level: 'error', source: 'push', message: 'APNs timeout for device_9f2a (504)' },
]

function CrashTest({ shouldCrash }: { shouldCrash: boolean }) {
  if (shouldCrash) {
    throw new Error('Simulated render failure in Playground')
  }
  return <Notice tone="success">Component tree is healthy.</Notice>
}

function renderBulkArchiveActions(selected: SampleRow[], clear: () => void) {
  return (
    <Button
      size="xs"
      variant="destructive"
      onClick={() => {
        const count = selected.length
        clear()
        toastUndo({
          message: `Archived ${count} tenant(s)`,
          onUndo: () => {
            toast.success('Restored archived tenants')
          },
        })
      }}
    >
      <Trash2 className="size-3" />
      Archive
    </Button>
  )
}

function createSampleColumns(onInspect: (row: SampleRow) => void): ColumnDef<SampleRow, unknown>[] {
  return [
    {
      accessorKey: 'id',
      header: ({ column }) => <DataTableColumnHeader column={column} title="ID" />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.id}</span>,
    },
    {
      accessorKey: 'name',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Name" />,
      cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <CatalogBadge source={STATUS_CATALOG} code={row.original.status} />,
    },
    {
      accessorKey: 'endpoints',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Endpoints" />,
      cell: ({ row }) => <span className="font-mono text-xs tabular">{row.original.endpoints}</span>,
    },
    {
      id: 'actions',
      header: () => <span className="block text-right">Actions</span>,
      cell: ({ row }) => (
        <div className="text-right">
          <Button variant="ghost" size="xs" onClick={() => onInspect(row.original)}>
            Inspect
          </Button>
        </div>
      ),
    },
  ]
}

export function App() {
  const [tab, setTab] = useState('overview')
  const { theme, setTheme } = useTheme({ defaultTheme: 'system' })
  const [locale, setLocale] = useState('en')
  const [secret, setSecret] = useState<SecretReveal | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [sheetRow, setSheetRow] = useState<SampleRow | null>(null)
  const [newName, setNewName] = useState('')
  const [password, setPassword] = useState('')
  const [enabled, setEnabled] = useState(true)
  const [pending, setPending] = useState(false)
  const [labPending, setLabPending] = useState(false)
  const [simLoading, setSimLoading] = useState(false)
  const [skeletonVariant, setSkeletonVariant] = useState<PageSkeletonVariant>('overview')
  const [showShellPreview, setShowShellPreview] = useState(false)

  // New patterns showcase state
  const [windowMode, setWindowMode] = useState<'1h' | '24h' | '7d'>('24h')
  const [region, setRegion] = useState<string | string[]>('hongkong')
  const [regions, setRegions] = useState<string | string[]>(['hongkong', 'seoul'])
  const [dateRange, setDateRange] = useState<DateRangeValue | null>(null)
  const [radioVal, setRadioVal] = useState('balanced')
  const [tenantSort, setTenantSort] = useState('newest')
  const [tenantView, setTenantView] = useState<'grid' | 'list'>('grid')
  const [cursorPage, setCursorPage] = useState(0)
  const [shouldCrash, setShouldCrash] = useState(false)

  if (showShellPreview) {
    return (
      <div className="relative">
        <ShellSkeleton variant={skeletonVariant} />
        <div className="fixed right-6 bottom-6 z-50">
          <Button size="sm" onClick={() => setShowShellPreview(false)}>
            Exit Shell Preview
          </Button>
        </div>
      </div>
    )
  }

  const columns = createSampleColumns(setSheetRow)

  return (
    <>
      <AdminShell
        product="UI Kit Playground"
        brandName="x0c"
        nav={NAV}
        activeId={tab}
        onSelectNav={setTab}
        enableCommandPalette
        user={{ email: 'alex@example.com', displayName: 'Alex Rivera' }}
        userMenuExtra={<ThemeMenuGroup value={theme} onChange={setTheme} />}
        onSignOut={() => toast.info('Sign out clicked')}
        topbarActions={
          <div className="flex items-center gap-1 rounded-md border border-border p-0.5">
            {(['system', 'light', 'dark'] as const).map((mode) => (
              <Button
                key={mode}
                size="xs"
                variant={theme === mode ? 'default' : 'ghost'}
                onClick={() => setTheme(mode)}
                aria-label={`Theme ${mode}`}
              >
                {mode === 'system' ? <Monitor /> : mode === 'light' ? <Sun /> : <Moon />}
              </Button>
            ))}
          </div>
        }
      >
        {tab === 'overview' && (
          <>
            <PageHeader
              title="Flat Monochrome Console"
              actions={
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSimLoading((v) => !v)}
                  >
                    {simLoading ? 'Show Loaded' : 'Simulate Loading'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
                    <Plus />
                    New Entity
                  </Button>
                  <LoadingButton
                    size="sm"
                    pending={pending}
                    onClick={() => {
                      setPending(true)
                      setTimeout(() => {
                        setPending(false)
                        setSecret({
                          title: 'Example API Key',
                          items: [{ label: 'Secret Key', value: 'pc_live_example_1234567890abcdef' }],
                        })
                      }, 300)
                    }}
                  >
                    Mint Secret
                  </LoadingButton>
                </>
              }
            />

            <MetricStrip
              loading={simLoading}
              items={[
                { label: 'Tenants', value: 3 },
                { label: 'Apps', value: 4 },
                { label: 'Active Endpoints', value: 12 },
                { label: '24h Delivered', value: 4820 },
                { label: 'Delivery Rate', value: '99.9%' },
              ]}
              className="xl:grid-cols-5"
            />

            <div className="mb-5">
              <DataTable
                columns={columns}
                data={simLoading ? [] : SAMPLE_ROWS}
                loading={simLoading}
                initialPageSize={5}
                pageSizeOptions={[5, 10, 20, 100]}
                searchPlaceholder="Filter tenants…"
                toolbarLeft={
                  <FilterSelect
                    value={tenantSort}
                    onValueChange={setTenantSort}
                    ariaLabel="Sort tenants"
                    options={[
                      { value: 'newest', label: 'Newest' },
                      { value: 'name', label: 'Name' },
                    ]}
                  />
                }
                toolbarRight={
                  <SegmentedControl<'grid' | 'list'>
                    size="sm"
                    ariaLabel="Tenant layout"
                    value={tenantView}
                    onValueChange={setTenantView}
                    options={[
                      { value: 'grid', label: 'Grid' },
                      { value: 'list', label: 'List' },
                    ]}
                  />
                }
                enableRowSelection
                onRowClick={(row) => setSheetRow(row)}
                bulkActions={renderBulkArchiveActions}
              />
            </div>

            <Panel title="Entities" badge={<Badge variant="secondary">2 active</Badge>} flush>
              <InsetList className="rounded-none border-0">
                <Row
                  icon={<RowIcon><ShieldCheck /></RowIcon>}
                  title="acme-api"
                  meta="Default tenant · com.example.acme"
                  actions={
                    <>
                      <StatusDot tone="success">Active</StatusDot>
                      <CopyButton value="acme-api" />
                    </>
                  }
                />
                <Row
                  icon={<RowIcon><KeyRound /></RowIcon>}
                  title="billing-svc"
                  meta="2 client bundle IDs"
                  actions={
                    <ConfirmAction
                      trigger={<Button variant="outline" size="xs">Revoke</Button>}
                      title="Revoke credential?"
                      description="Services using this key will immediately stop authenticating."
                      confirmLabel="Revoke"
                      onConfirm={async () => {
                        await new Promise((r) => setTimeout(r, 250))
                        toast.success('Revoked')
                      }}
                    />
                  }
                />
              </InsetList>
            </Panel>

            <EditorialSection title="已登录的设备" badge={<Badge variant="secondary">3</Badge>}>
              <InsetList>
                <Row
                  icon={<RowIcon><Monitor /></RowIcon>}
                  title="Safari · macOS"
                  meta="47.82.x.x · 活跃于刚刚"
                  actions={<Button size="sm" variant="outline">退出登录</Button>}
                />
              </InsetList>
            </EditorialSection>

            <EditorialSection
              title="通行密钥"
              action={
                <Button size="sm" variant="outline">
                  <Plus />
                  添加
                </Button>
              }
            >
              <InsetList>
                <Row
                  icon={<RowIcon><KeyRound /></RowIcon>}
                  title="MacBook Pro Touch ID"
                  meta="id.caozc.com · 添加于 2026年11月24日"
                />
              </InsetList>
            </EditorialSection>
          </>
        )}

        {tab === 'patterns' && (
          <>
            <PageHeader
              title="Patterns & Data Widgets"
              actions={
                <>
                  <ThemeSwitcher value={theme} onChange={setTheme} />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toastUndo({
                        message: 'Deleted webhook endpoint',
                        onUndo: () => {
                          toast.success('Undo applied')
                        },
                      })
                    }
                  >
                    Trigger Undo Toast
                  </Button>
                </>
              }
            />

            <div className="mb-5 space-y-2">
              <ConnectionBanner status="offline" pendingCount={3} onRetry={() => toast.info('Retrying…')} />
              <ConnectionBanner status="reconnecting" />
            </div>

            <Panel title="Selection, Filters & Popover">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="SegmentedControl">
                  <SegmentedControl
                    ariaLabel="Time window"
                    size="sm"
                    value={windowMode}
                    onValueChange={setWindowMode}
                    options={[
                      { value: '1h', label: '1h' },
                      { value: '24h', label: '24h' },
                      { value: '7d', label: '7d' },
                    ]}
                  />
                </FormField>
                <FormField label="DateRangePicker">
                  <DateRangePicker value={dateRange} onChange={setDateRange} includeTime />
                </FormField>
                <FormField label="Combobox (Single)">
                  <Combobox
                    options={COMBOBOX_OPTIONS}
                    value={region}
                    onChange={setRegion}
                    clearable
                    size="sm"
                    placeholder="Select region…"
                  />
                </FormField>
                <FormField label="Combobox (Multi)">
                  <Combobox
                    multiple
                    clearable
                    size="sm"
                    options={COMBOBOX_OPTIONS}
                    value={regions}
                    onChange={setRegions}
                    placeholder="Select regions…"
                  />
                </FormField>
                <FormField label="RadioGroup">
                  <RadioGroup value={radioVal} onValueChange={setRadioVal} className="flex gap-4">
                    <div className="flex items-center gap-2 text-xs">
                      <RadioGroupItem id="pg-rg-balanced" value="balanced" />
                      <label htmlFor="pg-rg-balanced" className="cursor-pointer">Balanced</label>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <RadioGroupItem id="pg-rg-strict" value="strict" />
                      <label htmlFor="pg-rg-strict" className="cursor-pointer">Strict</label>
                    </div>
                  </RadioGroup>
                </FormField>
                <FormField label="Popover & Squircle">
                  <div className="flex items-center gap-3">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button size="sm" variant="outline">Open Popover</Button>
                      </PopoverTrigger>
                      <PopoverContent align="start" className="text-xs">
                        Popover surface aligned with Flat Monochrome tokens.
                      </PopoverContent>
                    </Popover>
                    <Squircle className="size-9">
                      <span className="grid size-full place-items-center bg-primary text-xs font-semibold text-primary-foreground">
                        x0c
                      </span>
                    </Squircle>
                    <AppTile name="Forenote" size="md" squircle />
                  </div>
                </FormField>
              </div>
            </Panel>

            <Panel title="QuotaBar, Sparkline & DescriptionList">
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-3">
                  <QuotaBar label="API Requests" value={42} max={100} valueLabel="42k / 100k" />
                  <QuotaBar label="Token Budget" value={82} max={100} valueLabel="82%" />
                  <QuotaBar label="Storage Quota" value={96} max={100} valueLabel="96%" />
                </div>
                <div className="flex flex-wrap items-center gap-6">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Latency</span>
                    <Sparkline data={[18, 22, 19, 25, 21, 17, 16]} tone="success" ariaLabel="Latency trend" />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Error Rate</span>
                    <Sparkline data={[1, 2, 1, 4, 6, 5, 8]} tone="danger" ariaLabel="Error trend" />
                  </div>
                </div>
                <DescriptionList
                  items={[
                    { label: 'Service ID', value: 'svc_01928374', mono: true, copyValue: 'svc_01928374' },
                    { label: 'Region', value: 'hongkong (ap-east-1)' },
                    { label: 'Webhook URL', value: 'https://api.example.com/hooks', mono: true, span: 2 },
                  ]}
                />
              </div>
            </Panel>

            <Panel title="CodeBlock & LogViewer">
              <div className="space-y-4">
                <CodeBlock
                  title="audit_query.sql"
                  language="sql"
                  showLineNumbers
                  collapsible
                  code={`SELECT id, actor, action, created_at\nFROM audit_events\nWHERE tenant_id = 'tenant-1'\nORDER BY created_at DESC\nLIMIT 20;`}
                />
                <LogViewer entries={SAMPLE_LOGS} maxHeightClassName="h-44" />
              </div>
            </Panel>

            <Panel title="Cursor Pagination Preview" flush>
              <DataTable
                className="rounded-none border-0"
                searchable={false}
                columns={columns}
                data={SAMPLE_ROWS.slice(cursorPage * 3, cursorPage * 3 + 3)}
                cursorPagination={{
                  hasPreviousPage: cursorPage > 0,
                  hasNextPage: (cursorPage + 1) * 3 < SAMPLE_ROWS.length,
                  onPrevious: () => setCursorPage((p) => Math.max(0, p - 1)),
                  onNext: () => setCursorPage((p) => p + 1),
                  pageLabel: `Cursor #${cursorPage + 1}`,
                  summaryLabel: 'Stream window',
                }}
              />
            </Panel>

            <Panel
              title="ErrorBoundary & ErrorState"
              action={
                <Button size="xs" variant="outline" onClick={() => setShouldCrash(true)}>
                  Simulate Crash
                </Button>
              }
            >
              <ErrorBoundary onReset={() => setShouldCrash(false)}>
                <CrashTest shouldCrash={shouldCrash} />
              </ErrorBoundary>
            </Panel>
          </>
        )}

        {tab === 'placeholders' && (
          <>
            <PageHeader
              title="Placeholders & States"
              actions={
                <Button variant="outline" size="sm" onClick={() => setShowShellPreview(true)}>
                  Preview ShellSkeleton
                </Button>
              }
            />

            <Tabs
              value={skeletonVariant}
              onValueChange={(v) => setSkeletonVariant(v as PageSkeletonVariant)}
              className="mb-6"
            >
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="table">Table</TabsTrigger>
                <TabsTrigger value="list">List</TabsTrigger>
                <TabsTrigger value="detail">Detail</TabsTrigger>
              </TabsList>
            </Tabs>

            <Panel title={`PageSkeleton (${skeletonVariant})`}>
              <PageSkeleton variant={skeletonVariant} />
            </Panel>

            <Panel title="EmptyState" flush>
              <EmptyState
                icon={<Inbox />}
                title="No webhooks configured"
                description="Add an endpoint to receive delivery receipts."
                action={<Button size="sm">Create endpoint</Button>}
              />
            </Panel>

            <Panel title="ErrorState" flush>
              <ErrorState
                title="Failed to load metrics"
                description="The upstream collector returned HTTP 503."
                details="Error: ECONNREFUSED 127.0.0.1:9090"
                onRetry={() => toast.info('Retry clicked')}
              />
            </Panel>
          </>
        )}

        {tab === 'auth' && (
          <>
            <PageHeader
              title="Auth & Forms"
              actions={
                <LocaleSwitcher
                  value={locale}
                  onChange={setLocale}
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'zh-CN', label: '简体中文' },
                  ]}
                />
              }
            />

            <Panel title="Buttons, Badges & Toggles">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2" data-testid="button-matrix">
                  <Button variant="default">Default</Button>
                  <Button variant="destructive">Destructive</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="link">Link</Button>
                </div>
                <div className="flex flex-wrap items-center gap-2" data-testid="badge-matrix">
                  <Badge variant="default">Default</Badge>
                  <Badge variant="secondary">Secondary</Badge>
                  <Badge variant="destructive">Destructive</Badge>
                  <Badge variant="outline">Outline</Badge>
                  <CatalogBadge source={STATUS_CATALOG} code="active" variant="pill" />
                  <CatalogBadge source={STATUS_CATALOG} code="degraded" variant="tinted" />
                  <CatalogBadge source={STATUS_CATALOG} code="unknown_enum_code" />
                </div>
                <div className="flex flex-wrap items-center gap-6" data-testid="toggle-matrix">
                  <div className="flex items-center gap-2 text-sm">
                    <Switch id="pg-sw-on" checked aria-label="Switch On" />
                    <label htmlFor="pg-sw-on">Switch On</label>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Switch id="pg-sw-off" checked={false} aria-label="Switch Off" />
                    <label htmlFor="pg-sw-off">Switch Off</label>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Checkbox id="pg-cb-on" checked aria-label="Checked" />
                    <label htmlFor="pg-cb-on">Checked</label>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Checkbox id="pg-cb-off" checked={false} aria-label="Unchecked" />
                    <label htmlFor="pg-cb-off">Unchecked</label>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2" data-testid="notice-matrix">
                  <Notice tone="error">Error notice message</Notice>
                  <Notice tone="warning">Warning notice message</Notice>
                  <Notice tone="success">Success notice message</Notice>
                  <Notice tone="info">Info notice message</Notice>
                </div>
              </div>
            </Panel>

            <Panel title="Password & Catalog Badges">
              <div className="grid max-w-md gap-4">
                <FormField label="Password" htmlFor="pg-password">
                  <PasswordInput
                    id="pg-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                  />
                </FormField>
                <div className="flex flex-wrap items-center gap-2">
                  <CatalogBadge source={STATUS_CATALOG} code="active" variant="pill" />
                  <CatalogBadge source={STATUS_CATALOG} code="degraded" variant="tinted" />
                  <CatalogBadge source={STATUS_CATALOG} code="unknown_enum_code" />
                </div>
                <div className="space-y-3 border-t border-border pt-4" data-testid="zero-shift-lab">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      data-testid="lab-toggle-pending"
                      onClick={() => setLabPending((v) => !v)}
                    >
                      Toggle Pending
                    </Button>
                    <LoadingButton
                      type="button"
                      size="sm"
                      variant="outline"
                      pending={labPending}
                      data-testid="lab-loading-icon"
                    >
                      <Activity className="size-3.5" />
                      Probe
                    </LoadingButton>
                    <LoadingButton
                      type="button"
                      size="sm"
                      pending={labPending}
                      data-testid="lab-loading-text"
                    >
                      Save Changes
                    </LoadingButton>
                    <CopyButton
                      value="zero-shift-token"
                      label="Copy"
                      copiedLabel="Copied to clipboard"
                      showLabel
                      className="border border-border"
                    />
                  </div>
                  <div className="flex w-[112px] flex-col gap-1.5 overflow-hidden border border-border p-2" data-testid="bounded-badges">
                    <Badge variant="outline">
                      <span className="truncate">suzhou-alphaforge-postgres-prod</span>
                    </Badge>
                    <CatalogBadge source={[{ code: 'long', label: 'Very Long Production Environment Label', color: '#16794c' }]} code="long" variant="tinted" />
                    <StatusDot tone="danger">Unreachable connection timeout</StatusDot>
                  </div>
                </div>
              </div>
            </Panel>

            <Panel title="SignInScreen Preview" flush>
              <SignInScreen
                product="Console"
                ssoHref="#sso"
                onSsoClick={() => toast.info('SSO clicked')}
                localForm={
                  <FormField label="Token" htmlFor="pg-local-token">
                    <PasswordInput id="pg-local-token" placeholder="Paste admin token" />
                  </FormField>
                }
                className="min-h-[420px]"
              />
            </Panel>
          </>
        )}
      </AdminShell>

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="New Entity"
        submitLabel="Create"
        onSubmit={() => {
          toast.success(`Created ${newName || 'entity'}`)
          setNewName('')
          setDialogOpen(false)
        }}
      >
        <Notice tone="info">Forms open in focused modals so tables stay uncluttered.</Notice>
        <FormField label="Name" htmlFor="pg-name" error={newName.length === 1 ? 'At least 2 chars' : undefined}>
          <Input id="pg-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="acme-api" />
        </FormField>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Enabled</span>
          <Switch checked={enabled} onCheckedChange={setEnabled} />
        </div>
      </FormDialog>

      <DetailSheet
        open={!!sheetRow}
        onOpenChange={(open) => !open && setSheetRow(null)}
        title={sheetRow?.name ?? ''}
        description="Inspect entity details inside a slide-over drawer."
        footer={<Button onClick={() => setSheetRow(null)}>Close</Button>}
      >
        {sheetRow && (
          <>
            <DescriptionList
              items={[
                { label: 'ID', value: sheetRow.id, mono: true, copyValue: sheetRow.id },
                { label: 'Status', value: <CatalogBadge source={STATUS_CATALOG} code={sheetRow.status} /> },
                { label: 'Endpoints', value: sheetRow.endpoints, mono: true },
              ]}
            />
            <CodeBlock title="Raw Payload" language="json" code={JSON.stringify(sheetRow, null, 2)} />
          </>
        )}
      </DetailSheet>

      <SecretDialog secret={secret} onClose={() => setSecret(null)} />
      <Toaster />
    </>
  )
}
