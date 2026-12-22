import { KALLFI_OPERATIONS, type KallfiOperationId } from "./operations.js";
import { projectRecovery, type KallfiRecovery, type RecoveryRequestContext } from "./recovery.js";
import type {
  GenerationCreateRequest,
  Operation,
  OperationAcceptedResponse,
  SoulAcceptedResponse,
  SoulCreateRequest,
  Soul,
  SoulUpdateAcceptedResponse,
  SoulUpdateRequest,
  SourceAssetAcceptedResponse,
  SourceAssetCreateRequest,
} from "./generated.js";

export type FetchLike = (input: string | URL, init?: RequestInit) => Promise<Response>;

export type KallfiSurface = "nsfw-disabled" | "nsfw-enabled";
export interface OperationArguments {
  path?: Readonly<Record<string, string>>;
  query?: Readonly<Record<string, string | number | boolean | ReadonlyArray<string | number | boolean>>>;
  body?: unknown;
}
export type OperationOptions = Pick<DetailedRequestOptions, "idempotencyKey" | "signal" | "timeoutMs">;

export interface DetailedRequestOptions {
  body?: unknown;
  idempotencyKey?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
}
export interface DetailedResponse<T> {
  status: number;
  data: T;
  requestId?: string;
  retryAfter?: string;
  location?: string;
  contentType?: string;
}

const MAX_PREVIEW_BYTES = 1_048_576;

function isWebpImage(bytes: Uint8Array): boolean {
  if (bytes.length < 20) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const fourCC = (offset: number) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
  if (fourCC(0) !== "RIFF" || fourCC(8) !== "WEBP" || view.getUint32(4, true) !== bytes.length - 8)
    return false;
  let offset = 12;
  let image = false;
  const allowedDimensions = (width: number, height: number) =>
    width > 0 && width <= 1024 && height > 0 && height <= 1024;
  while (offset + 8 <= bytes.length) {
    const tag = fourCC(offset);
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (body + size > bytes.length) return false;
    if (tag === "VP8 ") {
      if (image || size < 10 || bytes[body + 3] !== 0x9d || bytes[body + 4] !== 0x01 || bytes[body + 5] !== 0x2a)
        return false;
      const frameTag = view.getUint16(body, true) | (bytes[body + 2]! << 16);
      if ((frameTag & 1) !== 0 || (frameTag >>> 5) > size - 10 ||
          !allowedDimensions(view.getUint16(body + 6, true) & 0x3fff, view.getUint16(body + 8, true) & 0x3fff))
        return false;
      image = true;
    } else if (tag === "VP8L") {
      if (image || size < 5 || bytes[body] !== 0x2f) return false;
      const dimensions = view.getUint32(body + 1, true);
      if ((dimensions >>> 29) !== 0 || !allowedDimensions((dimensions & 0x3fff) + 1, ((dimensions >>> 14) & 0x3fff) + 1))
        return false;
      image = true;
    } else if (tag === "VP8X") {
      if (size !== 10 || (bytes[body]! & 2) !== 0) return false;
      const dimension = (start: number) => view.getUint16(start, true) | (bytes[start + 2]! << 16);
      if (!allowedDimensions(dimension(body + 4) + 1, dimension(body + 7) + 1)) return false;
    } else if (tag === "ANIM" || tag === "ANMF") {
      return false;
    }
    offset = body + size + size % 2;
  }
  return image && offset === bytes.length;
}

export interface KallfiOptions {
  surface?: KallfiSurface;
  workspaceId?: string;
  maxResponseBytes?: number;
  apiKey: string;
  baseUrl?: string;
  fetch?: FetchLike;
  timeoutMs?: number;
}

export interface MutationOptions {
  idempotencyKey: string;
}

export interface WaitOptions {
  timeoutMs?: number;
  intervalMs?: number;
  signal?: AbortSignal;
}

export class KallfiWorkspaceUnsupportedError extends Error {
  readonly code = "workspace_capability_unsupported" as const;
  constructor() {
    super("The server does not support explicit Account workspace selection");
    this.name = "KallfiWorkspaceUnsupportedError";
  }
}

export class KallfiNetworkError extends Error {
  readonly cause: unknown;
  constructor(message: string, cause?: unknown) {
    super(message, { cause });
    this.name = "KallfiNetworkError";
    this.cause = cause;
  }
}

export class KallfiTimeoutError extends KallfiNetworkError {
  readonly timeoutMs: number;
  constructor(timeoutMs: number, cause?: unknown) {
    super(`Kallfi request timed out after ${timeoutMs}ms`, cause);
    this.name = "KallfiTimeoutError";
    this.timeoutMs = timeoutMs;
  }
}

/** A pending receipt is only a locator; it grants no reference admission. */
export interface ReferencePreflightReceipt {
  readonly version: 1;
  readonly packageId: string;
  readonly bindingFingerprint: string;
}

export interface ReferencePreflightPending {
  readonly referenceSafetyState: "pending";
  readonly receipt: ReferencePreflightReceipt;
}

export class KallfiApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly request_id?: string;
  readonly details?: Readonly<Record<string, string>>;
  readonly retry_after?: string;
  readonly outcome?: "mutation_outcome_unknown" | "read_projection_unavailable";
  readonly reconciliationRequired?: boolean;
  readonly automaticRetryAllowed?: boolean;
  readonly referencePreflight?: ReferencePreflightPending;
  readonly recovery?: KallfiRecovery;

  constructor(options: {
    status: number;
    code: string;
    message: string;
    request_id?: string;
    details?: Readonly<Record<string, string>>;
    retry_after?: string;
    outcome?: "mutation_outcome_unknown" | "read_projection_unavailable";
    reconciliationRequired?: boolean;
    automaticRetryAllowed?: boolean;
    referencePreflight?: ReferencePreflightPending;
    recovery?: KallfiRecovery;
  }) {
    super(options.message);
    this.name = "KallfiApiError";
    this.status = options.status;
    this.code = options.code;
    this.request_id = options.request_id;
    this.details = options.details;
    this.retry_after = options.retry_after;
    this.outcome = options.outcome;
    this.reconciliationRequired = options.reconciliationRequired;
    this.automaticRetryAllowed = options.automaticRetryAllowed;
    this.referencePreflight = options.referencePreflight;
    this.recovery = options.recovery;
  }

  get requestId(): string | undefined {
    return this.request_id;
  }
  get retryAfter(): string | undefined {
    return this.retry_after;
  }
}

function rejectTraversal(value: string): void {
  let decoded = value;
  for (let depth = 0; depth < 6; depth++) {
    if (decoded.split(/[\\/]/).some((segment) => segment === "." || segment === ".."))
      throw new TypeError("Dot path segments are not allowed");
    if (!/%[0-9a-f]{2}/i.test(decoded)) return;
    let next: string;
    try {
      next = decodeURIComponent(decoded);
    } catch {
      throw new TypeError("Path encoding is invalid");
    }
    if (next === decoded) return;
    decoded = next;
  }
  throw new TypeError("Nested path encoding is not allowed");
}
function encoded(value: string): string {
  if (typeof value !== "string" || !value || value.length > 2048)
    throw new TypeError("Path identifier is invalid");
  rejectTraversal(value);
  return encodeURIComponent(value);
}

function mutationKey(options: MutationOptions | string): string {
  const key = typeof options === "string" ? options : options.idempotencyKey;
  return key?.trim() ? key : "";
}

const responseToken = (value: string | null) =>
  value && !/[\r\n]/.test(value) && /^[A-Za-z0-9._:-]{1,128}$/.test(value) ? value : undefined;

function responseMetadata(response: Response, baseUrl: string) {
  const requestId = responseToken(response.headers.get("x-request-id"));
  const retryRaw = response.headers.get("retry-after");
  const retryAfter =
    retryRaw &&
    (/^\d{1,10}$/.test(retryRaw) ||
      (/^[A-Za-z]{3}, \d{2} [A-Za-z]{3} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(retryRaw) &&
        Number.isFinite(Date.parse(retryRaw))))
      ? retryRaw
      : undefined;
  const contentType = response.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  let location: string | undefined;
  const rawLocation = response.headers.get("location");
  if (rawLocation && rawLocation.length <= 2048) {
    try {
      const target = new URL(rawLocation, baseUrl);
      if (
        target.origin === baseUrl &&
        (target.pathname.startsWith("/v1/") || target.pathname.startsWith("/api/v1/")) &&
        !target.search &&
        !target.hash &&
        !target.username &&
        !target.password
      )
        location = target.toString();
    } catch {
      /* no untrusted metadata */
    }
  }
  return { status: response.status, requestId, retryAfter, location, contentType };
}

function pendingReferencePreflight(
  payload: Record<string, unknown> | undefined,
  status: number,
  apiKey: string,
): ReferencePreflightPending | undefined {
  if (status !== 409 || payload?.referenceSafetyState !== "pending") return undefined;
  const value = payload.receipt;
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const receipt = value as Record<string, unknown>;
  if (
    Object.keys(receipt).sort().join(",") !== "bindingFingerprint,packageId,version" ||
    receipt.version !== 1 ||
    typeof receipt.packageId !== "string" ||
    receipt.packageId.length !== 36 ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(receipt.packageId) ||
    typeof receipt.bindingFingerprint !== "string" ||
    receipt.bindingFingerprint.length !== 64 ||
    !/^[0-9a-f]{64}$/i.test(receipt.bindingFingerprint) ||
    receipt.packageId.includes(apiKey) ||
    receipt.bindingFingerprint.includes(apiKey)
  ) return undefined;
  return {
    referenceSafetyState: "pending",
    receipt: {
      version: 1,
      packageId: receipt.packageId,
      bindingFingerprint: receipt.bindingFingerprint,
    },
  };
}

function apiResponseError(
  payload: unknown,
  metadata: ReturnType<typeof responseMetadata>,
  apiKey: string,
  context?: RecoveryRequestContext,
): KallfiApiError {
  const root =
    payload && typeof payload === "object" ? (payload as Record<string, unknown>) : undefined;
  const envelope = root?.error;
  const value =
    envelope && typeof envelope === "object" ? (envelope as Record<string, unknown>) : undefined;
  const safeErrorCode = (candidate: unknown): string | undefined =>
    typeof candidate === "string" &&
    !/[\r\n]/.test(candidate) &&
    /^[a-z][a-z0-9_]{0,95}$/.test(candidate) &&
    !candidate.includes(apiKey)
      ? candidate
      : undefined;
  // Nested canonical envelopes retain precedence; never expose human prose/details.
  const code =
    safeErrorCode(value?.code) ?? safeErrorCode(root?.code) ?? safeErrorCode(envelope) ?? "http_error";
  const validRequestId = (candidate: unknown): string | undefined =>
    typeof candidate === "string" && !candidate.includes(apiKey)
      ? responseToken(candidate)
      : undefined;
  const id = validRequestId(metadata.requestId) ?? validRequestId(value?.request_id);
  const outcomeValue = value?.outcome ?? root?.outcome;
  const outcome =
    outcomeValue === "mutation_outcome_unknown" || outcomeValue === "read_projection_unavailable"
      ? outcomeValue
      : undefined;
  const reconciliation = value?.reconciliationRequired ?? root?.reconciliationRequired;
  const retry = value?.automaticRetryAllowed ?? root?.automaticRetryAllowed;
  return new KallfiApiError({
    status: metadata.status,
    referencePreflight: pendingReferencePreflight(root, metadata.status, apiKey),
    recovery: projectRecovery(root, metadata.status, code, apiKey, context),
    code,
    message: `Kallfi API request failed (${metadata.status})`,
    request_id: id,
    retry_after: metadata.retryAfter,
    outcome,
    reconciliationRequired: typeof reconciliation === "boolean" ? reconciliation : undefined,
    automaticRetryAllowed: typeof retry === "boolean" ? retry : undefined,
  });
}

export class Kallfi {
  readonly sourceAssets: SourceAssetsResource;
  readonly souls: SoulsResource;
  readonly operations: OperationsResource;
  private readonly baseUrl: string;
  private readonly accountBaseUrl: string;
  private readonly surface: KallfiSurface;
  private readonly apiKey: string;
  private readonly fetcher: FetchLike;
  private readonly timeoutMs: number;
  private readonly workspaceId?: string;
  private readonly maxResponseBytes: number;

  constructor(options: KallfiOptions) {
    if (!options.apiKey?.trim()) throw new TypeError("apiKey is required");
    this.apiKey = options.apiKey;
    const knownOrigins: Record<string, KallfiSurface> = {
      "https://kallfi.com": "nsfw-disabled",
      "https://kallfi.red": "nsfw-enabled",
      "https://acr.kallfi.com": "nsfw-disabled",
      "https://acr.kallfi.red": "nsfw-enabled",
      "https://api.kallfi.com": "nsfw-disabled",
      "https://api.kallfi.red": "nsfw-enabled",
    };
    let supplied: URL | undefined;
    if (options.baseUrl !== undefined) {
      try {
        supplied = new URL(options.baseUrl);
      } catch {
        throw new TypeError("baseUrl is invalid");
      }
    }
    const surface =
      options.surface ?? (supplied ? knownOrigins[supplied.origin] : undefined) ?? "nsfw-disabled";
    if (surface !== "nsfw-disabled" && surface !== "nsfw-enabled") throw new TypeError("surface is invalid");
    this.surface = surface;
    const expectedOrigin = surface === "nsfw-disabled" ? "https://api.kallfi.com" : "https://api.kallfi.red";
    const base = supplied ?? new URL(expectedOrigin);
    if (
      knownOrigins[base.origin] !== surface ||
      base.username ||
      base.password ||
      base.search ||
      base.hash ||
      !["", "/"].includes(base.pathname)
    ) {
      throw new TypeError("baseUrl must match the selected canonical surface");
    }
    const legacyAlias = base.origin === "https://acr.kallfi.com" || base.origin === "https://acr.kallfi.red";
    this.baseUrl = legacyAlias ? expectedOrigin : base.origin;
    this.accountBaseUrl =
      supplied && !legacyAlias ? supplied.origin : (surface === "nsfw-disabled" ? "https://kallfi.com" : "https://kallfi.red");
    if (
      options.workspaceId !== undefined &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(options.workspaceId)
    ) {
      throw new TypeError("workspaceId must be a UUID");
    }
    this.workspaceId = options.workspaceId;
    this.maxResponseBytes = options.maxResponseBytes ?? 2_097_152;
    if (
      !Number.isSafeInteger(this.maxResponseBytes) ||
      this.maxResponseBytes < 1 ||
      this.maxResponseBytes > 16_777_216
    )
      throw new TypeError("maxResponseBytes must be between 1 and 16777216");
    this.fetcher = options.fetch ?? globalThis.fetch;
    if (!this.fetcher) throw new TypeError("A fetch implementation is required");
    this.timeoutMs = options.timeoutMs ?? 30_000;
    if (!Number.isFinite(this.timeoutMs) || this.timeoutMs <= 0)
      throw new TypeError("timeoutMs must be positive");
    this.sourceAssets = new SourceAssetsResource(this);
    this.souls = new SoulsResource(this);
    this.operations = new OperationsResource(this);
  }

  static fromEnv(options: Omit<KallfiOptions, "apiKey"> = {}): Kallfi {
    const apiKey = process.env.KALLFI_API_KEY;
    if (!apiKey) throw new TypeError("KALLFI_API_KEY is required");
    return new Kallfi({ ...options, apiKey });
  }

  async operation<T = unknown>(
    operationId: KallfiOperationId,
    args: OperationArguments = {},
    options: OperationOptions = {},
  ): Promise<DetailedResponse<T>> {
    if (!Object.hasOwn(KALLFI_OPERATIONS, operationId)) throw new TypeError("Unknown operationId");
    const operation = KALLFI_OPERATIONS[operationId];
    if (operation.scope === "account" && this.workspaceId !== undefined)
      throw new TypeError("Account operations do not accept a workspace selector");
    if (Object.keys(args).some((key) => !["path", "query", "body"].includes(key)))
      throw new TypeError("Unknown operation argument");
    const paths = args.path ?? {};
    const query = args.query ?? {};
    const pathParameters: readonly { name: string; required: boolean }[] = operation.pathParameters;
    const queryParameters: readonly {
      name: string;
      required: boolean;
      array: boolean;
    }[] = operation.queryParameters;
    if (
      Object.keys(paths).some((key) => !pathParameters.some((parameter) => parameter.name === key)) ||
      Object.keys(query).some((key) => !queryParameters.some((parameter) => parameter.name === key))
    )
      throw new TypeError("Unknown path or query parameter");
    let path: string = operation.path;
    for (const parameter of pathParameters) {
      const value = paths[parameter.name];
      if (value === undefined) {
        if (parameter.required) throw new TypeError("Required path parameter is missing");
        continue;
      }
      path = path.replace(`{${parameter.name}}`, encoded(value));
    }
    if (/\{[^}]+\}/.test(path)) throw new TypeError("Required path parameter is missing");
    const encodedQuery = new URLSearchParams();
    for (const parameter of queryParameters) {
      const value = query[parameter.name];
      if (value === undefined) {
        if (parameter.required) throw new TypeError("Required query parameter is missing");
        continue;
      }
      const values = Array.isArray(value) ? value : [value];
      if (Array.isArray(value) && !parameter.array) throw new TypeError("Query parameter is not an array");
      for (const entry of values) {
        if (
          !["string", "number", "boolean"].includes(typeof entry) ||
          (typeof entry === "number" && !Number.isFinite(entry))
        )
          throw new TypeError("Query parameter is invalid");
        encodedQuery.append(parameter.name, String(entry));
      }
    }
    if (operation.bodyRequired && args.body === undefined)
      throw new TypeError("Required request body is missing");
    if (!operation.bodyAllowed && args.body !== undefined)
      throw new TypeError("Operation does not accept a request body");
    const suffix = encodedQuery.toString();
    const requestPath = suffix ? `${path}?${suffix}` : path;
    if (operation.scope === "account") {
      return this.performRequest<T>(
        operation.method,
        requestPath,
        { ...options, body: args.body },
        "account",
        operation.responseKind,
        operationId,
      );
    }
    return this.requestDetailed<T>(operation.method, requestPath, {
      body: args.body,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      timeoutMs: options.timeoutMs,
    });
  }

  async request<T>(method: string, path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
    return (await this.requestDetailed<T>(method, path, { body, idempotencyKey })).data;
  }

  async requestDetailed<T>(
    method: string,
    path: string,
    options: DetailedRequestOptions = {},
  ): Promise<DetailedResponse<T>> {
    if (this.workspaceId === undefined) return this.performRequest<T>(method, path, options, "business");
    const timeoutMs = options.timeoutMs ?? this.timeoutMs;
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || timeoutMs > 2_147_483_647)
      throw new TypeError("timeoutMs is invalid");
    const deadline = Date.now() + timeoutMs;
    await this.requireWorkspaceCapability({
      signal: options.signal,
      timeoutMs,
    });
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new KallfiTimeoutError(timeoutMs);
    try {
      return await this.performRequest<T>(method, path, { ...options, timeoutMs: remaining }, "business");
    } catch (error) {
      if (error instanceof KallfiTimeoutError) throw new KallfiTimeoutError(timeoutMs);
      throw error;
    }
  }

  private async requireWorkspaceCapability(
    options: Pick<DetailedRequestOptions, "signal" | "timeoutMs">,
  ): Promise<void> {
    try {
      const response = await this.performRequest<unknown>("GET", "/v1/capabilities", options, "capability");
      const value = response.data;
      if (
        response.status !== 200 ||
        response.contentType !== "application/json" ||
        !value ||
        typeof value !== "object" ||
        Array.isArray(value)
      )
        throw new KallfiWorkspaceUnsupportedError();
      const record = value as Record<string, unknown>;
      const fields = [
        "protocolVersion",
        "workspaceSelection",
        "selectorHeader",
        "omittedWorkspace",
        "explicitWorkspaceScopes",
        "accountOperationWorkspace",
      ];
      if (
        Object.keys(record).length !== fields.length ||
        fields.some((key) => !Object.hasOwn(record, key)) ||
        record.protocolVersion !== 1 ||
        record.workspaceSelection !== "account-principal-v1" ||
        record.selectorHeader !== "X-Kallfi-Workspace-ID" ||
        record.omittedWorkspace !== "personal" ||
        record.accountOperationWorkspace !== "personal-only" ||
        !Array.isArray(record.explicitWorkspaceScopes) ||
        record.explicitWorkspaceScopes.length !== 1 ||
        record.explicitWorkspaceScopes[0] !== "organization-runtime"
      )
        throw new KallfiWorkspaceUnsupportedError();
    } catch (error) {
      if (error instanceof KallfiTimeoutError || options.signal?.aborted) throw error;
      throw new KallfiWorkspaceUnsupportedError();
    }
  }

  private async performRequest<T>(
    method: string,
    path: string,
    options: DetailedRequestOptions,
    purpose: "business" | "capability" | "account",
    responseKind: "json" | "image" = "json",
    operationId?: KallfiOperationId,
  ): Promise<DetailedResponse<T>> {
    const verb = method.toUpperCase();
    if (!["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"].includes(verb))
      throw new TypeError("method is invalid");
    // Resolve only relative API paths: caller cannot redirect credentials or inject a selector header.
    if (!path.startsWith("/v1/") || path.startsWith("//") || /[\\#\r\n]/.test(path))
      throw new TypeError("path must be an API path");
    rejectTraversal(path.split("?", 1)[0]!);
    const origin = purpose === "account" ? this.accountBaseUrl : this.baseUrl;
    const mainHost = origin === "https://kallfi.com" || origin === "https://kallfi.red";
    if (mainHost && purpose !== "account")
      throw new TypeError("Main Kallfi hosts support account operations only");
    const url = new URL(mainHost ? `/api${path}` : path, origin);
    if (url.origin !== origin || !url.pathname.startsWith(mainHost ? "/api/v1/" : "/v1/"))
      throw new TypeError("path is invalid");
    const mutation = verb !== "GET" && verb !== "HEAD";
    if (
      mutation &&
      (!options.idempotencyKey?.trim() ||
        options.idempotencyKey.length > 128 ||
        /[\r\n]/.test(options.idempotencyKey))
    )
      throw new TypeError("idempotencyKey is required for mutations");
    const timeoutMs = options.timeoutMs ?? this.timeoutMs;
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || timeoutMs > 2_147_483_647)
      throw new TypeError("timeoutMs is invalid");
    const controller = new AbortController();
    let timedOut = false;
    const abort = () => controller.abort();
    options.signal?.addEventListener("abort", abort, { once: true });
    if (options.signal?.aborted) controller.abort();
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    const headers: Record<string, string> = {
      Accept: responseKind === "image" ? "image/webp, application/json" : "application/json",
    };
    if (purpose !== "capability") headers.Authorization = `Bearer ${this.apiKey}`;
    if (purpose === "business" && this.workspaceId !== undefined)
      headers["X-Kallfi-Workspace-ID"] = this.workspaceId;
    const responseLimit = purpose === "capability" ? 4096 : responseKind === "image"
      ? Math.min(MAX_PREVIEW_BYTES, this.maxResponseBytes) : this.maxResponseBytes;
    if (mutation) headers["Idempotency-Key"] = options.idempotencyKey!;
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    const aborted = () =>
      timedOut ? new KallfiTimeoutError(timeoutMs) : new KallfiNetworkError("Kallfi request was aborted");
    const withAbort = async <R>(pending: Promise<R>): Promise<R> => {
      // Always attach Promise.race handlers, even if custom fetch synchronously aborted.
      let rejectAbort: (() => void) | undefined;
      const cancellation = new Promise<never>((_resolve, reject) => {
        rejectAbort = () => reject(aborted());
        controller.signal.addEventListener("abort", rejectAbort, {
          once: true,
        });
        if (controller.signal.aborted) rejectAbort();
      });
      try {
        return await Promise.race([pending, cancellation]);
      } finally {
        if (rejectAbort) controller.signal.removeEventListener("abort", rejectAbort);
      }
    };
    try {
      if (controller.signal.aborted) throw aborted();
      const requestBody = options.body === undefined ? undefined : JSON.stringify(options.body);
      const response = await withAbort(
        this.fetcher(url.toString(), {
          method: verb,
          headers,
          body: requestBody,
          signal: controller.signal,
          redirect: "manual",
          cache: "no-store",
        }),
      );
      const metadata = responseMetadata(response, origin);
      const { requestId, retryAfter, contentType } = metadata;
      const fail = (code: string) =>
        new KallfiApiError({
          status: response.status,
          code,
          message: `Kallfi API request failed (${response.status})`,
          request_id: requestId,
          retry_after: retryAfter,
        });
      if (response.status >= 300 && response.status <= 399) {
        void response.body?.cancel().catch(() => undefined);
        throw fail("redirect_rejected");
      }
      if (response.status === 204 || verb === "HEAD") {
        void response.body?.cancel().catch(() => undefined);
        if (!response.ok) throw fail("http_error");
        if (responseKind === "image") throw fail("invalid_image_response");
        return { ...metadata, data: undefined as T };
      }
      const declaredLength = response.headers.get("content-length");
      let rejectionCode: string | undefined;
      const imageResponse = responseKind === "image" && response.ok;
      if (imageResponse && (response.status !== 200 || contentType !== "image/webp")) {
        rejectionCode = "invalid_image_response";
      } else if (!imageResponse && contentType !== "application/json" && !contentType?.endsWith("+json")) {
        rejectionCode = "non_json_response";
      } else if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > responseLimit) {
        rejectionCode = "response_too_large";
      }
      if (rejectionCode) {
        void response.body?.cancel().catch(() => undefined);
        throw fail(rejectionCode);
      }
      const reader = response.body?.getReader();
      const chunks: Uint8Array[] = [];
      let bytes = 0;
      if (reader) {
        try {
          for (;;) {
            const part = await withAbort(reader.read());
            if (part.done) break;
            bytes += part.value.byteLength;
            if (bytes > responseLimit) {
              void reader.cancel().catch(() => undefined);
              throw fail("response_too_large");
            }
            chunks.push(part.value);
          }
        } finally {
          if (controller.signal.aborted) void reader.cancel().catch(() => undefined);
          reader.releaseLock();
        }
      }
      const responseBytes = new Uint8Array(bytes);
      let offset = 0;
      for (const chunk of chunks) {
        responseBytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
      if (imageResponse) {
        if (!isWebpImage(responseBytes)) throw fail("invalid_image_response");
        return { ...metadata, data: responseBytes as T };
      }
      let payload: unknown;
      try {
        payload = bytes
          ? JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(responseBytes))
          : undefined;
      } catch {
        throw fail("invalid_json_response");
      }
      if (!response.ok) {
        const context = operationId ? {
          operationId,
          body: requestBody === undefined ? undefined : JSON.parse(requestBody),
          idempotencyKey: headers["Idempotency-Key"],
          surface: this.surface,
        } : undefined;
        throw apiResponseError(payload, metadata, this.apiKey, context);
      }
      return { ...metadata, data: payload as T };
    } catch (error) {
      if (error instanceof KallfiApiError || error instanceof KallfiNetworkError) throw error;
      if (controller.signal.aborted) throw aborted();
      throw new KallfiNetworkError("Kallfi request failed");
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener("abort", abort);
    }
  }
}

export class SourceAssetsResource {
  constructor(private readonly client: Kallfi) {}
  create(
    body: SourceAssetCreateRequest,
    options: MutationOptions | string,
  ): Promise<SourceAssetAcceptedResponse> {
    return this.client.request("POST", "/v1/soul-source-assets", body, mutationKey(options));
  }
}

export class SoulsResource {
  constructor(private readonly client: Kallfi) {}
  create(body: SoulCreateRequest, options: MutationOptions | string): Promise<SoulAcceptedResponse> {
    return this.client.request("POST", "/v1/souls", body, mutationKey(options));
  }
  retrieve(soulId: string): Promise<Soul> {
    return this.client.request("GET", `/v1/souls/${encoded(soulId)}`);
  }
  update(
    soulId: string,
    body: SoulUpdateRequest,
    options: MutationOptions | string,
  ): Promise<SoulUpdateAcceptedResponse> {
    return this.client.request("PATCH", `/v1/souls/${encoded(soulId)}`, body, mutationKey(options));
  }
  createResponse(
    soulId: string,
    body: import("./generated.js").ResponseCreateRequest,
    options: MutationOptions | string,
  ): Promise<OperationAcceptedResponse> {
    return this.client.request("POST", `/v1/souls/${encoded(soulId)}/responses`, body, mutationKey(options));
  }
  createGeneration(
    soulId: string,
    body: GenerationCreateRequest,
    options: MutationOptions | string,
  ): Promise<OperationAcceptedResponse> {
    return this.client.request(
      "POST",
      `/v1/souls/${encoded(soulId)}/generations`,
      body,
      mutationKey(options),
    );
  }
}

export class OperationsResource {
  constructor(private readonly client: Kallfi) {}
  retrieve(operationId: string): Promise<Operation> {
    return this.client.request("GET", `/v1/operations/${encoded(operationId)}`);
  }

  async wait(operationId: string, options: WaitOptions = {}): Promise<Operation> {
    const timeoutMs = options.timeoutMs ?? 120_000;
    const intervalMs = options.intervalMs ?? 2_000;
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new TypeError("timeoutMs must be positive");
    if (!Number.isFinite(intervalMs) || intervalMs < 100 || intervalMs > 30_000) {
      throw new TypeError("intervalMs must be between 100 and 30000");
    }

    const deadline = Date.now() + timeoutMs;
    const terminal = new Set<Operation["status"]>(["succeeded", "failed", "canceled"]);
    for (;;) {
      if (options.signal?.aborted) throw new KallfiNetworkError("Operation wait was aborted");
      const budget = deadline - Date.now();
      if (budget <= 0) throw new KallfiTimeoutError(timeoutMs);
      let operation: Operation;
      try {
        operation = (
          await this.client.requestDetailed<Operation>("GET", `/v1/operations/${encoded(operationId)}`, {
            signal: options.signal,
            timeoutMs: budget,
          })
        ).data;
      } catch (error) {
        if (error instanceof KallfiTimeoutError) throw new KallfiTimeoutError(timeoutMs);
        throw error;
      }
      if (Date.now() >= deadline) throw new KallfiTimeoutError(timeoutMs);
      if (terminal.has(operation.status)) return operation;
      const remaining = deadline - Date.now();
      await new Promise<void>((resolve, reject) => {
        let timer: ReturnType<typeof setTimeout>;
        const cleanup = () => options.signal?.removeEventListener("abort", onAbort);
        const onAbort = () => {
          clearTimeout(timer);
          cleanup();
          reject(new KallfiNetworkError("Operation wait was aborted"));
        };
        timer = setTimeout(
          () => {
            cleanup();
            resolve();
          },
          Math.min(intervalMs, remaining),
        );
        options.signal?.addEventListener("abort", onAbort, { once: true });
        if (options.signal?.aborted) onAbort();
      });
    }
  }
}
