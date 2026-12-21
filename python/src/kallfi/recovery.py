"""Finite, request-bound recovery fields returned by canonical Account operations."""

from __future__ import annotations

import math
import re
from datetime import datetime
from typing import Any, Literal, Optional, TypedDict, Union, cast


class MessageMediaPreflightReceipt(TypedDict):
    version: Literal[1]
    stageId: str
    bindingFingerprint: str


MessageMediaPhase = Literal[
    "body_pending", "clearance_pending", "interpretation_pending", "interpretation_processing"
]
MessageMediaFailureCode = Literal[
    "message_media_preflight_interpretation_failed",
    "message_media_preflight_interpretation_invalid",
    "message_media_preflight_interpretation_refused",
]


class _MessageMediaRecoveryCommon(TypedDict):
    bodyRevision: int
    conversationId: str
    receipt: MessageMediaPreflightReceipt


class _MessageMediaPendingRequired(_MessageMediaRecoveryCommon):
    mediaSafetyState: Literal["pending"]
    code: Literal["message_media_preflight_pending"]
    phase: MessageMediaPhase


class MessageMediaPreflightPending(_MessageMediaPendingRequired, total=False):
    continuationKey: str


class MessageMediaPreflightFailed(_MessageMediaRecoveryCommon):
    mediaSafetyState: Literal["failed"]
    code: MessageMediaFailureCode


MessageMediaPreflightRecovery = Union[MessageMediaPreflightPending, MessageMediaPreflightFailed]


class _FundingRoundingPolicy(TypedDict):
    visible: Literal["half_gem_ceil"]
    charge: Literal["round_half_up", "floor", "ceil"]


class AccountSoulFundingQuoteRecovery(TypedDict):
    actionId: str
    quoteId: str
    entityId: str
    webSurface: Literal["nsfw-disabled", "nsfw-enabled"]
    messageCount: int
    configuredValueCents: int
    chargeValueCents: int
    visibleGems: float
    visibleGemHalfUnits: int
    termsVersion: int
    budgetVersion: int
    operationCostValueCents: int
    operationCostPolicyVersionId: str
    gemValueVersionId: str
    gemValueVersion: int
    centsPerGemSnapshot: float
    roundingPolicy: _FundingRoundingPolicy
    resolvedAt: str
    expiresAt: str
    dependencyFingerprint: str
    maxMessageCount: int


class _ReconfirmationRequired(TypedDict):
    requiresReconfirmation: Literal[True]


FundingReason = Literal[
    "creator_fan_message_budget_quote_changed", "creator_fan_message_budget_mode_changed"
]


class PricingReconfirmationRecovery(_ReconfirmationRequired, total=False):
    reason: FundingReason
    nextFundingQuote: Optional[AccountSoulFundingQuoteRecovery]


class InsufficientGemsRecovery(TypedDict, total=False):
    requiredGems: Optional[float]
    bonusSpendPolicy: Literal["real_only", "bonus_first_then_bought"]


class VideoDurationOptionsRecovery(TypedDict):
    durationOptionsSeconds: list[int]


KallfiRecovery = Union[
    MessageMediaPreflightRecovery,
    PricingReconfirmationRecovery,
    InsufficientGemsRecovery,
    VideoDurationOptionsRecovery,
]


class RecoveryRequestContext(TypedDict):
    operationId: str
    body: Any
    idempotencyKey: Optional[str]
    surface: str


_UUID = r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"
_ACTION_UUID = r"[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}"
_FINGERPRINT = r"[0-9a-f]{64}"
_FUNDING_LOCATOR = r"[A-Za-z0-9._:-]{1,128}"
_MAX_SAFE = 9_007_199_254_740_991
_MESSAGE_OPERATIONS = {"prepareAccountMessageMedia", "getAccountMessageMediaPreparation"}
_MESSAGE_PHASES = {
    "body_pending",
    "clearance_pending",
    "interpretation_pending",
    "interpretation_processing",
}
_MESSAGE_FAILURES = {
    "message_media_preflight_interpretation_failed",
    "message_media_preflight_interpretation_invalid",
    "message_media_preflight_interpretation_refused",
}
_FUNDING_OPERATIONS = {"prepareAccountSoulMessageBudget", "commitAccountSoulMessageBudget"}
_FUNDING_REASONS = {
    "creator_fan_message_budget_quote_changed",
    "creator_fan_message_budget_mode_changed",
}
_QUOTE_INTEGERS = (
    "configuredValueCents",
    "chargeValueCents",
    "visibleGemHalfUnits",
    "termsVersion",
    "operationCostValueCents",
    "gemValueVersion",
)
_QUOTE_FIELDS = {
    "actionId",
    "quoteId",
    "entityId",
    "webSurface",
    "messageCount",
    "maxMessageCount",
    *_QUOTE_INTEGERS,
    "visibleGems",
    "budgetVersion",
    "operationCostPolicyVersionId",
    "gemValueVersionId",
    "centsPerGemSnapshot",
    "roundingPolicy",
    "resolvedAt",
    "expiresAt",
    "dependencyFingerprint",
}
_INSUFFICIENT_CODES = {
    "insufficient_gems",
    "insufficient_gem_value",
    "message_insufficient_gems",
    "message_offer_insufficient_gems",
    "sponsorship_insufficient_real_value",
    "sponsor_remix_campaign_insufficient_real_value",
}


def _record(value: Any) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def _safe_string(value: Any, pattern: str, api_key: str, flags: int = 0) -> bool:
    return (
        isinstance(value, str)
        and re.fullmatch(pattern, value, flags) is not None
        and not (api_key and api_key in value)
    )


def _uuid(value: Any, api_key: str) -> bool:
    return _safe_string(value, _UUID, api_key, re.IGNORECASE)


def _same_uuid(a: Any, b: Any, api_key: str) -> bool:
    return _uuid(a, api_key) and _uuid(b, api_key) and a.lower() == b.lower()


def _safe_int(value: Any, minimum: int = 1) -> bool:
    return type(value) is int and minimum <= value <= _MAX_SAFE


def _positive_amount(value: Any) -> bool:
    return type(value) in (int, float) and 0 < value <= _MAX_SAFE and math.isfinite(value)


def _message_receipt(value: Any, api_key: str) -> Optional[MessageMediaPreflightReceipt]:
    receipt = _record(value)
    if (
        set(receipt) != {"version", "stageId", "bindingFingerprint"}
        or type(receipt.get("version")) is not int
        or receipt["version"] != 1
        or not _uuid(receipt.get("stageId"), api_key)
        or not _safe_string(receipt.get("bindingFingerprint"), _FINGERPRINT, api_key)
    ):
        return None
    return {
        "version": 1,
        "stageId": receipt["stageId"],
        "bindingFingerprint": receipt["bindingFingerprint"],
    }


def _valid_continuation(value: Any, phase: str, revision: int, api_key: str) -> bool:
    if not isinstance(value, str) or len(value) > 128 or (api_key and api_key in value):
        return False
    if phase == "body_pending":
        return re.fullmatch(rf"body:{revision}:(?:{_FINGERPRINT}|uncommitted)", value) is not None
    return phase == "interpretation_pending" and _safe_string(
        value, rf"{_UUID}:[1-9][0-9]{{0,18}}", api_key, re.IGNORECASE
    )


def _message_recovery(
    root: dict[str, Any], code: str, context: RecoveryRequestContext, api_key: str
) -> Optional[MessageMediaPreflightRecovery]:
    request = _record(context["body"])
    body = _record(request.get("body"))
    query = _record(request.get("query"))
    receipt = _message_receipt(root.get("receipt"), api_key)
    revision = root.get("bodyRevision")
    conversation = root.get("conversationId")
    if (
        type(body.get("version")) is not int
        or body["version"] != 1
        or not _safe_string(context["idempotencyKey"], _ACTION_UUID, api_key, re.IGNORECASE)
        or not _uuid(body.get("draftId"), api_key)
        or receipt is None
        or not _safe_int(revision)
        or not _safe_int(body.get("bodyRevision"))
        or revision != body["bodyRevision"]
        or not _uuid(conversation, api_key)
    ):
        return None
    query_id = query.get("id")
    if _uuid(query_id, api_key):
        if not _same_uuid(query_id, conversation, api_key):
            return None
    elif not _safe_string(
        query_id, rf"compose:{_UUID}(?::entity:{_UUID})?", api_key, re.IGNORECASE
    ):
        return None
    if "receipt" in body:
        retained = _message_receipt(body["receipt"], api_key)
        if retained is None or not _same_uuid(retained["stageId"], receipt["stageId"], api_key):
            return None
        if (
            context["operationId"] == "getAccountMessageMediaPreparation"
            and retained["bindingFingerprint"] != receipt["bindingFingerprint"]
        ):
            return None
    if root.get("mediaSafetyState") == "failed" and code in _MESSAGE_FAILURES:
        failed: MessageMediaPreflightFailed = {
            "bodyRevision": revision,
            "conversationId": cast(str, conversation),
            "receipt": receipt,
            "mediaSafetyState": "failed",
            "code": cast(MessageMediaFailureCode, code),
        }
        return failed
    phase = root.get("phase")
    if (
        root.get("mediaSafetyState") != "pending"
        or code != "message_media_preflight_pending"
        or not isinstance(phase, str)
        or phase not in _MESSAGE_PHASES
    ):
        return None
    result: MessageMediaPreflightPending = {
        "bodyRevision": revision,
        "conversationId": cast(str, conversation),
        "receipt": receipt,
        "mediaSafetyState": "pending",
        "code": "message_media_preflight_pending",
        "phase": cast(MessageMediaPhase, phase),
    }
    if "continuationKey" in root:
        if not _valid_continuation(root["continuationKey"], phase, revision, api_key):
            return None
        result["continuationKey"] = root["continuationKey"]
    return result


def _timestamp(value: Any, api_key: str) -> bool:
    pattern = r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})"
    if not _safe_string(value, pattern, api_key):
        return False
    try:
        datetime.fromisoformat(re.sub(r"(\.\d{6})\d+", r"\1", value.replace("Z", "+00:00")))
        return True
    except ValueError:
        return False


def _funding_quote(
    value: Any, context: RecoveryRequestContext, api_key: str
) -> Optional[AccountSoulFundingQuoteRecovery]:
    quote = _record(value)
    body = _record(_record(context["body"]).get("body"))
    previous = _record(body.get("quote"))
    count = (
        body.get("messageCount")
        if context["operationId"] == "prepareAccountSoulMessageBudget"
        else previous.get("messageCount")
    )
    if set(quote) != _QUOTE_FIELDS:
        return None
    if (
        not all(
            _safe_string(quote[key], _ACTION_UUID, api_key, re.IGNORECASE)
            for key in ("actionId", "quoteId", "entityId")
        )
        or not _same_uuid(quote["actionId"], context["idempotencyKey"], api_key)
        or not _same_uuid(quote["entityId"], body.get("entityId"), api_key)
        or quote["webSurface"] != context["surface"]
        or not _safe_int(count)
        or quote["messageCount"] != count
        or (
            previous
            and (
                not _same_uuid(previous.get("actionId"), context["idempotencyKey"], api_key)
                or not _same_uuid(previous.get("entityId"), body.get("entityId"), api_key)
                or previous.get("webSurface") != context["surface"]
            )
        )
    ):
        return None
    if (
        not _safe_int(quote["messageCount"])
        or not _safe_int(quote["maxMessageCount"])
        or quote["messageCount"] > quote["maxMessageCount"]
        or quote["maxMessageCount"] > 75_000
        or quote["messageCount"] % 50
        or quote["maxMessageCount"] % 50
        or not all(_safe_int(quote[key]) for key in _QUOTE_INTEGERS)
        or not _safe_int(quote["budgetVersion"], 0)
        or not _positive_amount(quote["visibleGems"])
        or not _positive_amount(quote["centsPerGemSnapshot"])
    ):
        return None
    if (
        not _safe_string(quote["operationCostPolicyVersionId"], _FUNDING_LOCATOR, api_key)
        or not _safe_string(quote["gemValueVersionId"], _FUNDING_LOCATOR, api_key)
        or not _safe_string(quote["dependencyFingerprint"], _FUNDING_LOCATOR, api_key)
        or not _timestamp(quote["resolvedAt"], api_key)
        or not _timestamp(quote["expiresAt"], api_key)
    ):
        return None
    rounding = _record(quote["roundingPolicy"])
    if (
        set(rounding) != {"visible", "charge"}
        or rounding["visible"] != "half_gem_ceil"
        or rounding["charge"] not in ("round_half_up", "floor", "ceil")
    ):
        return None
    return cast(AccountSoulFundingQuoteRecovery, quote)


def project_recovery(
    root: dict[str, Any],
    status: int,
    code: str,
    api_key: str,
    context: Optional[RecoveryRequestContext],
) -> Optional[KallfiRecovery]:
    if status == 409 and context and context["operationId"] in _MESSAGE_OPERATIONS:
        message = _message_recovery(root, code, context, api_key)
        if message is not None:
            return message
    if status == 409 and code == "pricing_stale" and root.get("requiresReconfirmation") is True:
        stale: PricingReconfirmationRecovery = {"requiresReconfirmation": True}
        reason = root.get("reason")
        if (
            context
            and context["operationId"] in _FUNDING_OPERATIONS
            and isinstance(reason, str)
            and reason in _FUNDING_REASONS
        ):
            stale["reason"] = cast(FundingReason, reason)
            if "nextFundingQuote" in root and root["nextFundingQuote"] is None:
                stale["nextFundingQuote"] = None
            elif reason == "creator_fan_message_budget_quote_changed":
                quote = _funding_quote(root.get("nextFundingQuote"), context, api_key)
                if quote is not None:
                    stale["nextFundingQuote"] = quote
        return stale
    if (
        status == 400
        and code == "generate_video_duration_not_supported"
        and context
        and context["operationId"] in ("preparePostGeneration", "generatePost")
        and _record(_record(context["body"]).get("controls")).get("modality") == "video"
    ):
        options = root.get("durationOptionsSeconds")
        if (
            isinstance(options, list)
            and len(options) <= 60
            and all(_safe_int(duration) and duration <= 60 for duration in options)
            and len(set(options)) == len(options)
        ):
            return {"durationOptionsSeconds": list(options)}
    if status in (400, 402, 409, 422) and code in _INSUFFICIENT_CODES:
        insufficient: InsufficientGemsRecovery = {}
        amount = root.get("requiredGems")
        if "requiredGems" in root and (amount is None or _positive_amount(amount)):
            insufficient["requiredGems"] = amount
        policy = root.get("bonusSpendPolicy")
        if policy in ("real_only", "bonus_first_then_bought"):
            insufficient["bonusSpendPolicy"] = policy
        return insufficient or None
    return None
