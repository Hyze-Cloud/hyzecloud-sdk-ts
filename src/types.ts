export type Runtime = "node" | "bun" | "python" | "go";
export type DatabaseEngine = "postgresql" | "mysql" | "mongodb" | "redis";

export type AppListStatus =
  | "running"
  | "stopped"
  | "paused"
  | "restarting"
  | "error"
  | "exited"
  | "created"
  | "unknown"
  | string;

export type DatabaseStatus =
  | "provisioning"
  | "running"
  | "stopped"
  | "failed"
  | "deleting"
  | "restoring"
  | string;

export type InvoiceStatus =
  | "PENDING"
  | "PAID"
  | "EXPIRED"
  | "CANCELLED"
  | "REFUNDED"
  | "FAILED"
  | string;

export type BillingInterval = "month" | "quarter" | "semiannual" | "year";

export type HyzeClientOptions = {
  /** API key (`hyze_...`). Required unless you pass a custom fetch with cookies. */
  apiKey?: string;
  /** Default: `https://api.hyzecloud.com/api` */
  baseUrl?: string;
  /** Optional workspace/org scope for multi-workspace keys */
  workspaceId?: string;
  /** Optional AbortSignal applied to every request unless overridden */
  signal?: AbortSignal;
  /** Custom fetch (defaults to global fetch) */
  fetch?: typeof fetch;
  /** Extra headers on every request */
  headers?: Record<string, string>;
};

export type RequestOptions = {
  method?: string;
  query?: Record<string, string | number | boolean | null | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
  /** When true, do not JSON-stringify body (FormData / Blob) */
  rawBody?: boolean;
  signal?: AbortSignal;
};

// ── Apps ────────────────────────────────────────────────────────────────────

/** App row from GET /apps/ */
export type AppListItem = {
  id: string;
  name: string;
  workspaceId: string;
  runtime: Runtime | string;
  status: AppListStatus;
  ramMB: number;
  domain: string | null;
  createdAt: string;
  updatedAt: string;
};

/** @deprecated Prefer AppListItem */
export type AppSummary = AppListItem;

export type ContainerStats = {
  cpuPercent: number;
  memoryMB: number;
  memoryLimitMB: number;
  pids: number;
  networkRxBytes: number;
  networkTxBytes: number;
};

/** App detail from GET /apps/:id (public shape; no Docker image/install internals). */
export type AppDetail = {
  id: string;
  name: string;
  status: string;
  createdAt?: string;
  runtime: Runtime | string;
  startupCommand?: string;
  exposePort?: number;
  subdomain?: string;
  publishedPort?: number;
  publicUrl?: string;
  autoRestart?: boolean;
  sourceType?: "zip" | "github" | string;
  sourceRepoOwner?: string;
  sourceRepoName?: string;
  sourceBranch?: string;
  sourcePath?: string;
  autoDeploy?: boolean;
  autoBackup?: boolean;
  lastAutoBackupAt?: string;
  lastDeployedCommitSha?: string;
  stats?: ContainerStats;
};

export type AppsListResponse = {
  success: true;
  apps: AppListItem[];
  meta: { total: number };
};

export type AppDetailResponse = {
  success: true;
  container: AppDetail;
};

export type AppLogsResponse = {
  success: true;
  logs: string;
};

export type AppEnvResponse = {
  success: true;
  envVars: Record<string, string>;
};

/** Status de um deploy — espelha `application_deploy_logs.status` na API. */
export type AppDeploymentStatus =
  | "queued"
  | "building"
  | "success"
  | "failed"
  | "superseded"
  | "cancelled";

export type AppDeployment = {
  id: string;
  status: AppDeploymentStatus;
  title: string | null;
  description: string | null;
  error: string | null;
  /** Código estruturado da falha (HYZE-120); null quando não falhou. */
  errorCode: string | null;
  logs: string | null;
  logsStatus: string | null;
  createdAt: string;
  commitSha: string | null;
  repository: string | null;
  branch: string | null;
  source: string | null;
  retryOfDeploymentId: string | null;
  /** Como o container terminou (HYZE-228); null = nunca reportado. */
  exitCode: number | null;
  oomKilled: boolean | null;
  /** Só em `queued`: por que o deploy ainda não começou (HYZE-152/153). */
  waitingReason: string | null;
  waitingDetail: string | null;
  /** Posição na fila do dispatcher (HYZE-258); null fora de `queued`. */
  queuePosition: number | null;
  queuePositionOnMachine: number | null;
};

export type AppDeploymentsResponse = {
  success: true;
  deployments: AppDeployment[];
  currentDeploymentId: string | null;
  activeDeploymentId: string | null;
  meta: { total: number; page: number; limit: number; totalPages: number };
};

export type DeployFromZipInput = {
  file: Blob | File | Buffer | Uint8Array | ArrayBuffer;
  /** Filename for the ZIP part (default: app.zip) */
  filename?: string;
  name: string;
  runtime: Runtime;
  memoryMB: number;
  /**
   * Optional start command.
   * - Omit or pass `"auto"` → Hyze detects the right command (Vite, Next, Node, static, Python…).
   * - Pass a custom shell command to override.
   */
  startupCommand?: string;
  envVars?: Record<string, string> | string;
  exposePort?: number;
  subdomain?: string;
  autoRestart?: boolean;
  machineId?: string;
  workspaceId?: string;
};

export type DeployFromRepoInput = {
  name: string;
  runtime: Runtime;
  memoryMB: number;
  /**
   * Optional start command.
   * - Omit or pass `"auto"` → Hyze detects the right command.
   * - Pass a custom shell command to override.
   */
  startupCommand?: string;
  envVars?: Record<string, string> | string;
  exposePort?: number;
  subdomain?: string;
  autoDeploy?: boolean;
  machineId?: string;
  workspaceId?: string;
  repository: {
    id: string | number;
    owner: string;
    name: string;
    branch: string;
    path?: string;
    githubInstallationId?: string | number;
  };
};

export type UpdateAppSettingsInput = {
  name?: string;
  runtime?: Runtime;
  memoryMB?: number;
  startupCommand?: string;
  exposePort?: number | null;
  subdomain?: string | null;
  autoRestart?: boolean;
};

// ── Databases ───────────────────────────────────────────────────────────────

/** Public database row — no Docker containerId/volumeName/internal host. */
export type DatabaseItem = {
  id: string;
  name: string;
  engine: DatabaseEngine | string;
  version: string;
  status: DatabaseStatus;
  memoryMB: number;
  storageGB: number;
  /** Public proxy host when available */
  host?: string | null;
  /** Public proxy port when available */
  port?: number | null;
  username: string;
  databaseName: string;
  /** Password masked in connection string */
  connectionString?: string | null;
  lastError?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DatabasesListResponse = {
  success: true;
  databases: DatabaseItem[];
};

export type DatabaseResponse = {
  success: true;
  database: DatabaseItem;
  operationId?: string;
};

export type CreateDatabaseInput = {
  name: string;
  engine: DatabaseEngine;
  version?: string;
  memoryMB?: number;
  storageGB?: number;
  username?: string;
  password?: string;
  databaseName?: string;
  machineId?: string;
  workspaceId?: string;
};

// ── API keys ────────────────────────────────────────────────────────────────

export type ApiKeyItem = {
  id: string;
  name: string | null;
  start: string | null;
  prefix: string | null;
  enabled: boolean;
  remaining: number | null;
  lastRequest: string | Date | null;
  expiresAt: string | Date | null;
  createdAt: string | Date | null;
  updatedAt: string | Date | null;
};

/** Present only on create — secret is shown once. */
export type ApiKeyCreated = ApiKeyItem & {
  key?: string;
};

export type ApiKeysListResponse = {
  success: true;
  keys: ApiKeyItem[];
};

export type ApiKeyCreateResponse = {
  success: true;
  key: ApiKeyCreated;
};

export type ApiKeyUpdateResponse = {
  success: true;
  key: ApiKeyItem;
};

export type CreateApiKeyInput = {
  name: string;
  expiresIn?: number | null;
  remaining?: number;
  /** Server forces workspace binding; client metadata is merged safely. */
  metadata?: Record<string, unknown>;
};

export type UpdateApiKeyInput = {
  name?: string;
  enabled?: boolean;
  remaining?: number;
  metadata?: Record<string, unknown>;
};

// ── Invoices ────────────────────────────────────────────────────────────────

export type InvoicePlanSummary = {
  id: string;
  name: string;
  price: number;
};

export type InvoiceBilling = {
  interval: BillingInterval | string;
  months: number;
  discountPercent: number;
  priceCents: number;
  planExpiresAt: string | Date | null;
  planPriceId?: string | null;
};

/** List item — no PIX payload or provider internals. */
export type InvoiceListItem = {
  id: string;
  planId: string;
  method: string;
  amount: number;
  status: InvoiceStatus;
  expiresAt: string | Date | null;
  paidAt: string | Date | null;
  appliedAt: string | Date | null;
  failureReason: string | null;
  createdAt: string | Date;
  billing: InvoiceBilling;
  plan: InvoicePlanSummary | null;
};

/** Checkout / status — PIX fields only when includePix or on create. */
export type InvoiceDetail = InvoiceListItem & {
  brCode: string | null;
  brCodeBase64: string | null;
};

export type InvoicesListResponse = {
  success: true;
  invoices: InvoiceListItem[];
};

export type InvoiceDetailResponse = {
  success: true;
  invoice: InvoiceDetail;
};

export type CreatePixInvoiceInput = {
  planId: string;
  interval?: BillingInterval;
};

// ── Plans ───────────────────────────────────────────────────────────────────

export type PlanPriceInfo = {
  id: string;
  interval: BillingInterval;
  months: number;
  discountPercent: number;
  priceCents: number;
};

export type PlanInfo = {
  id: string;
  name: string;
  price: number;
  /** List endpoints use ramMB; /current uses totalRAM (both accepted). */
  ramMB?: number;
  vcpu?: number;
  totalRAM?: number;
  totalVCPU?: number;
  estimatedProjects: number;
  prices?: PlanPriceInfo[];
};

export type PlanUsage = {
  usedRAM: number;
  availableRAM: number;
  ramPercentage: number;
  totalApps: number;
  totalDatabases: number;
};

export type CurrentPlanResponse = {
  success: true;
  plan: PlanInfo;
  usage: PlanUsage;
  billing: {
    interval: BillingInterval | string;
    months: number;
    planExpiresAt: string | Date | null;
    downgradedToFree: boolean;
  };
};

export type PlansListResponse = {
  success: true;
  plans: PlanInfo[];
};

// ── GitHub ──────────────────────────────────────────────────────────────────

export type GithubStatusResponse = {
  success: true;
  connected: boolean;
  hasRequiredScope: boolean;
  missingScopes: string[];
  provider: "github_app" | null;
  installationId?: string;
  accountLogin?: string;
  appConfigured: boolean;
};

/** Estado do domínio próprio de um app (DNS e roteamento). */
export type DomainStatus = "pending" | "verified" | "active" | "failed" | "released";

/** Estado do certificado SSL do domínio. */
export type DomainSslStatus = "none" | "pending" | "active" | "failed";

export type AppDomain = {
  id: string;
  appId: string | null;
  hostname: string;
  status: DomainStatus;
  sslStatus: DomainSslStatus;
  /** Código de erro estável (`DOMAIN_*`) quando a verificação falhou; senão `null`. */
  verificationErrors: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Para onde o CNAME do domínio precisa apontar. */
  cnameTarget: string;
  /** Registro TXT de posse, quando a plataforma já tem um. */
  ownershipVerification?: { name: string; value: string | null; type: string | null } | null;
};

export type AppDomainsResponse = { success: true; domains: AppDomain[] };
export type AppDomainResponse = { success: true; domain: AppDomain };

export type DeploymentLogsResponse = {
  success: true;
  /** Log de instalação e build que a plataforma guardou para aquela tentativa. */
  logs: string;
  /** `pending`, `available`, `unavailable` ou `skipped`. */
  logsStatus: string;
};

export type TransferAppInput = {
  /** Workspace de destino. */
  targetOrganizationId: string;
};

export type Tag = {
  id: string;
  name: string;
  color: string;
  /** Quantos apps e bancos usam a tag, quando a API informa. */
  appCount?: number;
  databaseCount?: number;
};

export type TagsListResponse = { success: true; tags: Tag[] };
export type TagResponse = { success: true; tag: Tag };

export type CreateTagInput = {
  /** 1 a 40 caracteres, único no workspace. */
  name: string;
  color?: string;
};

export type UpdateTagInput = {
  name?: string;
  color?: string;
};

/** Substitui o conjunto de tags de um app ou banco: `tagIds` é a lista final. */
export type SetTagLinksInput = {
  kind: "app" | "database";
  id: string;
  tagIds: string[];
};

