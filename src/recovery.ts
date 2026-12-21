import type { AccountSoulFundingQuote } from "./generated.js";

export interface MessageMediaPreflightReceipt {
  readonly version: 1;
  readonly stageId: string;
  readonly bindingFingerprint: string;
}

type MessageMediaPhase =
  | "body_pending"
  | "clearance_pending"
  | "interpretation_pending"
  | "interpretation_processing";
type MessageMediaFailureCode =
  | "message_media_preflight_interpretation_failed"
  | "message_media_preflight_interpretation_invalid"
  | "message_media_preflight_interpretation_refused";

export type MessageMediaPreflightRecovery = Readonly<{
  bodyRevision: number;
  conversationId: string;
  receipt: MessageMediaPreflightReceipt;
}> &
  (
    | Readonly<{
        mediaSafetyState: "pending";
        code: "message_media_preflight_pending";
        phase: MessageMediaPhase;
        continuationKey?: string;
      }>
    | Readonly<{ mediaSafetyState: "failed"; code: MessageMediaFailureCode }>
  );

export interface PricingReconfirmationRecovery {
  readonly requiresReconfirmation: true;
  readonly reason?:
    | "creator_fan_message_budget_quote_changed"
    | "creator_fan_message_budget_mode_changed";
  readonly nextFundingQuote?: AccountSoulFundingQuote | null;
}

export interface InsufficientGemsRecovery {
  readonly requiredGems?: number | null;
  readonly bonusSpendPolicy?: "real_only" | "bonus_first_then_bought";
}

export interface VideoDurationOptionsRecovery {
  readonly durationOptionsSeconds: readonly number[];
}

export type KallfiRecovery =
  | MessageMediaPreflightRecovery
  | PricingReconfirmationRecovery
  | InsufficientGemsRecovery
  | VideoDurationOptionsRecovery;

export interface RecoveryRequestContext {
  operationId: string;
  body: unknown;
  idempotencyKey?: string;
  surface: "nsfw-disabled" | "nsfw-enabled";
}

const record = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const actionUuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fingerprintPattern = /^[0-9a-f]{64}$/;
const fundingLocatorPattern = /^[A-Za-z0-9._:-]{1,128}$/;
const safeString = (
  value: unknown,
  pattern: RegExp,
  apiKey: string,
): value is string =>
  typeof value === "string" &&
  !/[\r\n]/.test(value) &&
  pattern.test(value) &&
  !value.includes(apiKey);
const uuid = (value: unknown, apiKey: string): value is string =>
  safeString(value, uuidPattern, apiKey) && value.length === 36;
const sameUuid = (a: unknown, b: unknown, apiKey: string): boolean =>
  uuid(a, apiKey) && uuid(b, apiKey) && a.toLowerCase() === b.toLowerCase();
const safeInteger = (value: unknown, minimum = 1): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= minimum;
const positiveAmount = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value > 0 &&
  value <= Number.MAX_SAFE_INTEGER;

const messageOperations = new Set([
  "prepareAccountMessageMedia",
  "getAccountMessageMediaPreparation",
]);
const messagePhases = new Set<MessageMediaPhase>([
  "body_pending",
  "clearance_pending",
  "interpretation_pending",
  "interpretation_processing",
]);
const messageFailures = new Set<MessageMediaFailureCode>([
  "message_media_preflight_interpretation_failed",
  "message_media_preflight_interpretation_invalid",
  "message_media_preflight_interpretation_refused",
]);

function messageReceipt(
  value: unknown,
  apiKey: string,
): MessageMediaPreflightReceipt | undefined {
  const receipt = record(value);
  if (
    !receipt ||
    Object.keys(receipt).sort().join(",") !==
      "bindingFingerprint,stageId,version" ||
    receipt.version !== 1 ||
    !uuid(receipt.stageId, apiKey) ||
    !safeString(receipt.bindingFingerprint, fingerprintPattern, apiKey) ||
    receipt.bindingFingerprint.length !== 64
  )
    return undefined;
  return {
    version: 1,
    stageId: receipt.stageId,
    bindingFingerprint: receipt.bindingFingerprint,
  };
}

function validContinuation(
  value: unknown,
  phase: MessageMediaPhase,
  revision: number,
  apiKey: string,
): value is string {
  if (
    typeof value !== "string" ||
    value.includes(apiKey) ||
    value.length > 128 ||
    /[\r\n]/.test(value)
  )
    return false;
  if (phase === "body_pending")
    return new RegExp(`^body:${revision}:(?:[0-9a-f]{64}|uncommitted)$`).test(
      value,
    );
  if (phase !== "interpretation_pending") return false;
  const [id, generation, ...rest] = value.split(":");
  return (
    rest.length === 0 &&
    uuid(id, apiKey) &&
    typeof generation === "string" &&
    /^[1-9][0-9]{0,18}$/.test(generation)
  );
}

function messageRecovery(
  root: Record<string, unknown>,
  code: string,
  context: RecoveryRequestContext,
  apiKey: string,
): MessageMediaPreflightRecovery | undefined {
  const request = record(context.body);
  const input = record(request?.body);
  const query = record(request?.query);
  const receipt = messageReceipt(root.receipt, apiKey);
  if (
    !input ||
    input.version !== 1 ||
    !safeString(context.idempotencyKey, actionUuidPattern, apiKey) ||
    !uuid(input.draftId, apiKey) ||
    !receipt ||
    !safeInteger(root.bodyRevision) ||
    root.bodyRevision !== input.bodyRevision ||
    !uuid(root.conversationId, apiKey)
  )
    return undefined;
  const queryId = query?.id;
  // Compose locators resolve to a newly assigned conversation UUID server-side.
  if (uuid(queryId, apiKey)) {
    if (!sameUuid(queryId, root.conversationId, apiKey)) return undefined;
  } else if (
    !safeString(
      queryId,
      /^compose:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?::entity:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?$/i,
      apiKey,
    )
  )
    return undefined;
  if (input.receipt !== undefined) {
    const retained = messageReceipt(input.receipt, apiKey);
    if (!retained || !sameUuid(retained.stageId, receipt.stageId, apiKey))
      return undefined;
    if (
      context.operationId === "getAccountMessageMediaPreparation" &&
      retained.bindingFingerprint !== receipt.bindingFingerprint
    )
      return undefined;
  }
  const common = {
    bodyRevision: root.bodyRevision,
    conversationId: root.conversationId,
    receipt,
  };
  if (
    root.mediaSafetyState === "failed" &&
    messageFailures.has(code as MessageMediaFailureCode)
  )
    return {
      ...common,
      mediaSafetyState: "failed",
      code: code as MessageMediaFailureCode,
    };
  if (
    root.mediaSafetyState !== "pending" ||
    code !== "message_media_preflight_pending" ||
    !messagePhases.has(root.phase as MessageMediaPhase)
  )
    return undefined;
  const phase = root.phase as MessageMediaPhase;
  if (
    root.continuationKey !== undefined &&
    !validContinuation(root.continuationKey, phase, root.bodyRevision, apiKey)
  )
    return undefined;
  return {
    ...common,
    mediaSafetyState: "pending",
    code,
    phase,
    ...(typeof root.continuationKey === "string"
      ? { continuationKey: root.continuationKey }
      : {}),
  };
}

const fundingOperations = new Set([
  "prepareAccountSoulMessageBudget",
  "commitAccountSoulMessageBudget",
]);
const fundingReasons = new Set([
  "creator_fan_message_budget_quote_changed",
  "creator_fan_message_budget_mode_changed",
]);
const quoteIntegers = [
  "configuredValueCents",
  "chargeValueCents",
  "visibleGemHalfUnits",
  "termsVersion",
  "operationCostValueCents",
  "gemValueVersion",
] as const;
const quoteFields = [
  "actionId",
  "quoteId",
  "entityId",
  "webSurface",
  "messageCount",
  "maxMessageCount",
  ...quoteIntegers,
  "visibleGems",
  "budgetVersion",
  "operationCostPolicyVersionId",
  "gemValueVersionId",
  "centsPerGemSnapshot",
  "roundingPolicy",
  "resolvedAt",
  "expiresAt",
  "dependencyFingerprint",
];
const timestampPattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;

function fundingQuote(
  value: unknown,
  context: RecoveryRequestContext,
  apiKey: string,
): AccountSoulFundingQuote | undefined {
  const quote = record(value);
  const input = record(record(context.body)?.body);
  const previous = record(input?.quote);
  const count =
    context.operationId === "prepareAccountSoulMessageBudget"
      ? input?.messageCount
      : previous?.messageCount;
  if (
    !quote ||
    !input ||
    Object.keys(quote).sort().join(",") !== [...quoteFields].sort().join(",")
  )
    return undefined;
  if (
    ![quote.actionId, quote.quoteId, quote.entityId].every(
      (value) =>
        safeString(value, actionUuidPattern, apiKey) && value.length === 36,
    ) ||
    !sameUuid(quote.actionId, context.idempotencyKey, apiKey) ||
    !sameUuid(quote.entityId, input.entityId, apiKey) ||
    quote.webSurface !== context.surface ||
    quote.messageCount !== count ||
    (previous &&
      (!sameUuid(previous.actionId, context.idempotencyKey, apiKey) ||
        !sameUuid(previous.entityId, input.entityId, apiKey) ||
        previous.webSurface !== context.surface))
  )
    return undefined;
  if (
    !safeInteger(quote.messageCount) ||
    !safeInteger(quote.maxMessageCount) ||
    quote.messageCount > quote.maxMessageCount ||
    quote.maxMessageCount > 75_000 ||
    quote.messageCount % 50 !== 0 ||
    quote.maxMessageCount % 50 !== 0 ||
    !quoteIntegers.every((key) => safeInteger(quote[key])) ||
    !safeInteger(quote.budgetVersion, 0) ||
    !positiveAmount(quote.visibleGems) ||
    !positiveAmount(quote.centsPerGemSnapshot)
  )
    return undefined;
  if (
    !safeString(
      quote.operationCostPolicyVersionId,
      fundingLocatorPattern,
      apiKey,
    ) ||
    !safeString(quote.gemValueVersionId, fundingLocatorPattern, apiKey) ||
    !safeString(quote.dependencyFingerprint, fundingLocatorPattern, apiKey) ||
    !safeString(quote.resolvedAt, timestampPattern, apiKey) ||
    !safeString(quote.expiresAt, timestampPattern, apiKey) ||
    !Number.isFinite(Date.parse(quote.resolvedAt)) ||
    !Number.isFinite(Date.parse(quote.expiresAt))
  )
    return undefined;
  const rounding = record(quote.roundingPolicy);
  if (
    !rounding ||
    Object.keys(rounding).sort().join(",") !== "charge,visible" ||
    rounding.visible !== "half_gem_ceil" ||
    typeof rounding.charge !== "string" ||
    !["round_half_up", "floor", "ceil"].includes(rounding.charge)
  )
    return undefined;
  // Every exact field, including the nested policy, has been validated above.
  return quote as unknown as AccountSoulFundingQuote;
}

const insufficientCodes = new Set([
  "insufficient_gems",
  "insufficient_gem_value",
  "message_insufficient_gems",
  "message_offer_insufficient_gems",
  "sponsorship_insufficient_real_value",
  "sponsor_remix_campaign_insufficient_real_value",
]);

export function projectRecovery(
  root: Record<string, unknown> | undefined,
  status: number,
  code: string,
  apiKey: string,
  context?: RecoveryRequestContext,
): KallfiRecovery | undefined {
  if (!root) return undefined;
  if (status === 409 && context && messageOperations.has(context.operationId)) {
    const message = messageRecovery(root, code, context, apiKey);
    if (message) return message;
  }
  if (
    status === 409 &&
    code === "pricing_stale" &&
    root.requiresReconfirmation === true
  ) {
    const reason =
      context &&
      fundingOperations.has(context.operationId) &&
      typeof root.reason === "string" &&
      fundingReasons.has(root.reason)
        ? (root.reason as PricingReconfirmationRecovery["reason"])
        : undefined;
    const nextFundingQuote =
      reason && context && root.nextFundingQuote === null
        ? null
        : reason === "creator_fan_message_budget_quote_changed" && context
          ? fundingQuote(root.nextFundingQuote, context, apiKey)
          : undefined;
    return {
      requiresReconfirmation: true,
      ...(reason ? { reason } : {}),
      ...(nextFundingQuote !== undefined ? { nextFundingQuote } : {}),
    };
  }
  if (
    status === 400 &&
    code === "generate_video_duration_not_supported" &&
    context &&
    ["preparePostGeneration", "generatePost"].includes(context.operationId) &&
    record(record(context.body)?.controls)?.modality === "video"
  ) {
    const options = root.durationOptionsSeconds;
    if (
      Array.isArray(options) &&
      options.length <= 60 &&
      options.every((duration) => safeInteger(duration) && duration <= 60) &&
      new Set(options).size === options.length
    )
      return { durationOptionsSeconds: [...options] };
  }
  if ([400, 402, 409, 422].includes(status) && insufficientCodes.has(code)) {
    const requiredGems =
      root.requiredGems === null || positiveAmount(root.requiredGems)
        ? root.requiredGems
        : undefined;
    const bonusSpendPolicy =
      root.bonusSpendPolicy === "real_only" ||
      root.bonusSpendPolicy === "bonus_first_then_bought"
        ? root.bonusSpendPolicy
        : undefined;
    if (requiredGems !== undefined || bonusSpendPolicy !== undefined)
      return {
        ...(requiredGems !== undefined ? { requiredGems } : {}),
        ...(bonusSpendPolicy ? { bonusSpendPolicy } : {}),
      };
  }
  return undefined;
}
