import asyncio
import json

import httpx
import pytest

from kallfi import AsyncKallfi, Kallfi, KallfiAPIError

ACTION = "018f3f2a-0000-7000-8000-000000000001"
ROOM = "12f3b968-b723-4f12-8f53-9b2a87924ae3"
DRAFT = "018f3f2a-0000-7000-8000-000000000003"
STAGE = "209e9d1a-f5da-48d4-8162-c8ec592ef5dc"
ATTACHMENT = "018f3f2a-0000-7000-8000-000000000005"
ENTITY = "018f3f2a-0000-7000-8000-000000000006"
SECRET = "fixture-secret-key"
RECEIPT = {"version": 1, "stageId": STAGE, "bindingFingerprint": "a" * 64}
MESSAGE = {
    "query": {"id": ROOM},
    "body": {
        "version": 1,
        "draftId": DRAFT,
        "bodyRevision": 1,
        "body": "Synthetic fixture",
        "media": [{"type": "image", "assetId": ATTACHMENT}],
    },
}
PENDING = {
    "mediaSafetyState": "pending",
    "code": "message_media_preflight_pending",
    "bodyRevision": 1,
    "conversationId": ROOM,
    "phase": "interpretation_pending",
    "continuationKey": ATTACHMENT + ":1",
    "receipt": RECEIPT,
}
RETAINED = {**MESSAGE, "body": {**MESSAGE["body"], "receipt": RECEIPT}}
QUOTE = {
    "actionId": ACTION,
    "quoteId": ATTACHMENT,
    "entityId": ENTITY,
    "webSurface": "nsfw-disabled",
    "messageCount": 50,
    "configuredValueCents": 100,
    "chargeValueCents": 100,
    "visibleGems": 10,
    "visibleGemHalfUnits": 20,
    "termsVersion": 1,
    "budgetVersion": 0,
    "operationCostValueCents": 2,
    "operationCostPolicyVersionId": "fixture-policy-version",
    "gemValueVersionId": STAGE,
    "gemValueVersion": 1,
    "centsPerGemSnapshot": 10,
    "roundingPolicy": {"visible": "half_gem_ceil", "charge": "round_half_up"},
    "resolvedAt": "2026-12-19T18:00:00.000Z",
    "expiresAt": "2026-12-19T18:01:00+00:00",
    "dependencyFingerprint": "fixture-native-quote",
    "maxMessageCount": 75000,
}
BUDGET = {"body": {"entityId": ENTITY, "quote": QUOTE}}
STALE = {
    "code": "pricing_stale",
    "error": "pricing_stale",
    "reason": "creator_fan_message_budget_quote_changed",
    "requiresReconfirmation": True,
    "nextFundingQuote": QUOTE,
}


@pytest.mark.parametrize("surface,domain", [("nsfw-disabled", "com"), ("nsfw-enabled", "red")])
def test_exact_message_pending_sync_and_async_reuse_same_stage(surface, domain):
    seen = []

    def handler(request):
        seen.append((str(request.url), json.loads(request.content)))
        if len(seen) % 2:
            return httpx.Response(409, json={**PENDING, "rawProviderPayload": SECRET})
        return httpx.Response(200, json={"mediaSafetyState": "accepted", "receipt": RECEIPT})

    with httpx.Client(
        base_url=f"https://api.kallfi.{domain}", transport=httpx.MockTransport(handler)
    ) as client:
        sdk = Kallfi(api_key=SECRET, surface=surface, http_client=client)
        with pytest.raises(KallfiAPIError) as caught:
            sdk.call("prepareAccountMessageMedia", body=MESSAGE, idempotency_key=ACTION)
        assert caught.value.recovery == PENDING
        assert caught.value.details is None
        assert SECRET not in str(vars(caught.value))
        result = sdk.call(
            "getAccountMessageMediaPreparation", body=RETAINED, idempotency_key=ACTION
        )
        assert result.data["mediaSafetyState"] == "accepted"

    async def verify_async():
        async with httpx.AsyncClient(
            base_url=f"https://api.kallfi.{domain}", transport=httpx.MockTransport(handler)
        ) as client:
            sdk = AsyncKallfi(api_key=SECRET, surface=surface, http_client=client)
            with pytest.raises(KallfiAPIError) as caught:
                await sdk.call("prepareAccountMessageMedia", body=MESSAGE, idempotency_key=ACTION)
            assert caught.value.recovery == PENDING
            result = await sdk.call(
                "getAccountMessageMediaPreparation", body=RETAINED, idempotency_key=ACTION
            )
            assert result.data["receipt"] == RECEIPT

    asyncio.run(verify_async())
    assert (
        seen
        == [
            (f"https://kallfi.{domain}/api/v1/account/actions/prepareAccountMessageMedia", MESSAGE),
            (
                f"https://kallfi.{domain}/api/v1/account/actions/getAccountMessageMediaPreparation",
                RETAINED,
            ),
        ]
        * 2
    )


@pytest.mark.parametrize(
    "payload,operation,status",
    [
        ({**PENDING, "bodyRevision": 2}, "getAccountMessageMediaPreparation", 409),
        ({**PENDING, "conversationId": ENTITY}, "getAccountMessageMediaPreparation", 409),
        (
            {**PENDING, "receipt": {**RECEIPT, "stageId": ENTITY}},
            "getAccountMessageMediaPreparation",
            409,
        ),
        (
            {**PENDING, "receipt": {**RECEIPT, "bindingFingerprint": "b" * 64}},
            "getAccountMessageMediaPreparation",
            409,
        ),
        (
            {**PENDING, "receipt": {**RECEIPT, "raw": SECRET}},
            "getAccountMessageMediaPreparation",
            409,
        ),
        (
            {**PENDING, "continuationKey": ATTACHMENT + ":1\n"},
            "getAccountMessageMediaPreparation",
            409,
        ),
        ({**PENDING, "phase": "accepted"}, "getAccountMessageMediaPreparation", 409),
        (
            {**PENDING, "continuationKey": "https://signed.example/private"},
            "getAccountMessageMediaPreparation",
            409,
        ),
        (PENDING, "getAccountCreatorPlan", 409),
        (PENDING, "getAccountMessageMediaPreparation", 403),
    ],
)
def test_message_projection_drops_wrong_binding_and_private_fields(payload, operation, status):
    with httpx.Client(
        base_url="https://api.kallfi.com",
        transport=httpx.MockTransport(
            lambda _: httpx.Response(status, json={**payload, "raw": SECRET})
        ),
    ) as client:
        sdk = Kallfi(api_key=SECRET, http_client=client)
        with pytest.raises(KallfiAPIError) as caught:
            sdk.call(operation, body=RETAINED, idempotency_key=ACTION)
        assert caught.value.recovery is None
        assert SECRET not in str(vars(caught.value))


def test_message_prepare_can_advance_same_stage_revision_and_failed_stage_is_explicit():
    advanced = {
        **PENDING,
        "bodyRevision": 2,
        "phase": "body_pending",
        "continuationKey": "body:2:" + "b" * 64,
        "receipt": {**RECEIPT, "bindingFingerprint": "b" * 64},
    }
    failed = {
        "mediaSafetyState": "failed",
        "code": "message_media_preflight_interpretation_refused",
        "bodyRevision": 1,
        "conversationId": ROOM,
        "receipt": RECEIPT,
    }
    for payload, operation, body in [
        (
            advanced,
            "prepareAccountMessageMedia",
            {**RETAINED, "body": {**RETAINED["body"], "bodyRevision": 2}},
        ),
        (failed, "getAccountMessageMediaPreparation", RETAINED),
    ]:
        with httpx.Client(
            base_url="https://api.kallfi.com",
            transport=httpx.MockTransport(
                lambda _: httpx.Response(409, json={**payload, "private": SECRET})
            ),
        ) as client:
            sdk = Kallfi(api_key=SECRET, http_client=client)
            with pytest.raises(KallfiAPIError) as caught:
                sdk.call(operation, body=body, idempotency_key=ACTION)
            assert caught.value.recovery == payload


def test_budget_quote_binding_and_insufficient_gems_safe_recovery():
    expected = {
        "reason": STALE["reason"],
        "requiresReconfirmation": True,
        "nextFundingQuote": QUOTE,
    }
    invalid = [
        {**QUOTE, "actionId": ROOM},
        {**QUOTE, "entityId": ROOM},
        {**QUOTE, "webSurface": "nsfw-enabled"},
        {**QUOTE, "messageCount": 100},
        {**QUOTE, "dependencyFingerprint": SECRET},
        {**QUOTE, "raw": SECRET},
    ]
    for payload, status, recovery in [
        (STALE, 409, expected),
        *[
            (
                {**STALE, "nextFundingQuote": replacement},
                409,
                {"requiresReconfirmation": True, "reason": STALE["reason"]},
            )
            for replacement in invalid
        ],
        (
            {"code": "insufficient_gems", "requiredGems": 10.5, "bonusSpendPolicy": "real_only"},
            402,
            {"requiredGems": 10.5, "bonusSpendPolicy": "real_only"},
        ),
        ({"code": "unrelated", "requiredGems": 10.5, "bonusSpendPolicy": "real_only"}, 402, None),
    ]:
        with httpx.Client(
            base_url="https://api.kallfi.com",
            transport=httpx.MockTransport(
                lambda _: httpx.Response(status, json={**payload, "private": SECRET})
            ),
        ) as client:
            sdk = Kallfi(api_key=SECRET, http_client=client)
            with pytest.raises(KallfiAPIError) as caught:
                sdk.call("commitAccountSoulMessageBudget", body=BUDGET, idempotency_key=ACTION)
            assert caught.value.recovery == recovery
            assert SECRET not in str(vars(caught.value))


@pytest.mark.parametrize(
    "operation,input_body,options,expected",
    [
        ("preparePostGeneration", {"controls": {"modality": "video"}}, [5, 10, 15],
         {"durationOptionsSeconds": [5, 10, 15]}),
        ("generatePost", {"controls": {"modality": "video"}}, [5, 10, 15],
         {"durationOptionsSeconds": [5, 10, 15]}),
        ("preparePostGeneration", {"controls": {"modality": "video"}}, [5, 5], None),
        ("preparePostGeneration", {"controls": {"modality": "video"}}, [61], None),
        ("preparePostGeneration", {"controls": {"modality": "video"}}, [True], None),
        ("preparePostGeneration", {"controls": {"modality": "image"}}, [5], None),
        ("getAccountGemWallet", {}, [5], None),
    ],
)
def test_video_duration_options_are_bounded_and_request_specific(
    operation, input_body, options, expected
):
    calls = []

    def handler(request):
        calls.append(json.loads(request.content))
        return httpx.Response(400, json={
            "code": "generate_video_duration_not_supported",
            "error": SECRET,
            "durationOptionsSeconds": options,
        })

    with httpx.Client(
        base_url="https://api.kallfi.com", transport=httpx.MockTransport(handler)
    ) as client:
        sdk = Kallfi(api_key=SECRET, http_client=client)
        with pytest.raises(KallfiAPIError) as caught:
            sdk.call(operation, body=input_body, idempotency_key=ACTION)
        error = caught.value
        assert error.status == 400
        assert error.code == "generate_video_duration_not_supported"
        assert error.recovery == expected
        assert error.details is None
        assert SECRET not in str(vars(error))
    assert calls == [input_body]
