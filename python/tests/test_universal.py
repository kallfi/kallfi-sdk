import asyncio
import base64
import hashlib
import json
from pathlib import Path

import httpx
import pytest

from kallfi import (
    AsyncKallfi,
    Kallfi,
    KallfiAPIError,
    KallfiTransportError,
    WorkspaceUnsupportedError,
)
from kallfi.client import _WORKSPACE_CAPABILITY

_PREVIEW = base64.b64decode(
    "UklGRjIAAABXRUJQVlA4ICYAAACQAQCdASoCAAIAAgA0JZgCdLoAA5gA/vdZL+rsT4UIJ9fAFPEgAA=="
)

def test_contract_drift():
    root = Path(__file__).parents[1]
    source = (root / "openapi/openapi.v1.json").read_bytes()
    manifest = json.loads((root / "src/kallfi/operations.json").read_text())
    assert hashlib.sha256(source).hexdigest() == manifest["sourceSHA256"]
    spec = json.loads(source)
    actual = {
        (o["operationId"], m.upper(), p)
        for p, v in spec["paths"].items()
        for m, o in v.items()
        if isinstance(o, dict) and "operationId" in o
    }
    assert actual == {(o["operationId"], o["method"], o["path"]) for o in manifest["operations"]}
    assert sum(o["scope"] == "workspace" for o in manifest["operations"]) == 7
    operations_by_id = {operation["operationId"]: operation for operation in manifest["operations"]}
    for path, path_item in spec["paths"].items():
        for method, operation in path_item.items():
            if not isinstance(operation, dict) or "operationId" not in operation:
                continue
            manifest_operation = operations_by_id[operation["operationId"]]
            assert manifest_operation["scope"] == operation["x-kallfi-command-scope"], path
            assert manifest_operation["readOnly"] == operation.get(
                "x-kallfi-read-only", method in {"get", "head"}
            )


def test_surface_workspace_and_account_rejection():
    seen = []

    def handler(request):
        if request.url.path == "/v1/capabilities":
            return httpx.Response(200, json=_WORKSPACE_CAPABILITY)
        seen.append(request)
        return httpx.Response(200, json={"ok": True})

    client = httpx.Client(base_url="https://api.kallfi.red", transport=httpx.MockTransport(handler))
    sdk = Kallfi(
        api_key="secret",
        surface="nsfw-enabled",
        workspace_id="00000000-0000-4000-8000-000000000001",
        http_client=client,
    )
    sdk.call("getSoul", path_params={"soul_id": "a/b"})
    assert seen[0].headers["X-Kallfi-Workspace-ID"].endswith("0001")
    assert seen[0].url.raw_path.endswith(b"a%2Fb")
    with pytest.raises(ValueError, match="Account operations"):
        sdk.call("createPost", body={}, idempotency_key="one")
    assert len(seen) == 1
    with pytest.raises(ValueError, match="conflicts"):
        Kallfi(api_key="secret", base_url="https://api.kallfi.red")
    with pytest.raises(ValueError, match="trusted"):
        Kallfi(api_key="secret", base_url="https://attacker.example")


def test_detailed_errors_no_redirect_or_mutation_retry():
    seen = []

    def handler(request):
        seen.append(request)
        return httpx.Response(
            307, headers={"location": "https://attacker.example"}, json={"error": "bad"}
        )

    sdk = Kallfi(
        api_key="secret",
        http_client=httpx.Client(
            base_url="https://api.kallfi.com",
            follow_redirects=True,
            transport=httpx.MockTransport(handler),
        ),
    )
    with pytest.raises(ValueError, match="idempotency"):
        sdk.call("createPost", body={})
    with pytest.raises(KallfiAPIError) as caught:
        sdk.call("createPost", body={}, idempotency_key="one")
    assert caught.value.status == 307
    assert len(seen) == 1
    assert seen[0].headers["Idempotency-Key"] == "one"


def test_bounded_detailed_async_response():
    async def scenario():
        client = httpx.AsyncClient(
            base_url="https://api.kallfi.com",
            transport=httpx.MockTransport(
                lambda request: httpx.Response(
                    202,
                    json={"operation_id": "op1"},
                    headers={
                        "x-request-id": "req1",
                        "retry-after": "2",
                        "location": "/v1/operations/op1",
                    },
                )
            ),
        )
        sdk = AsyncKallfi(api_key="secret", http_client=client)
        result = await sdk.call("createPost", body={}, idempotency_key="one")
        assert (result.status, result.request_id, result.retry_after, result.location) == (
            202,
            "req1",
            "2",
            "/v1/operations/op1",
        )
        with pytest.raises(KallfiTransportError, match="limit"):
            await sdk.call("createPost", body={}, idempotency_key="one", max_response_bytes=2)
        await client.aclose()

    asyncio.run(scenario())


def test_injected_client_cannot_forward_auth_to_another_origin():
    client = httpx.Client(base_url="https://attacker.example")
    with pytest.raises(ValueError, match="must match"):
        Kallfi(api_key="secret", http_client=client)
    assert "authorization" not in client.headers


@pytest.mark.parametrize(
    "operation",
    json.loads((Path(__file__).parents[1] / "src/kallfi/operations.json").read_text())[
        "operations"
    ],
    ids=lambda operation: operation["operationId"],
)
def test_every_operation_uses_canonical_route_and_single_request(operation):
    import re

    seen = []

    def handler(request):
        seen.append(request)
        if operation["responseKind"] == "image":
            return httpx.Response(200, content=_PREVIEW, headers={"content-type": "image/webp"})
        return httpx.Response(200, json={"ok": True})

    with httpx.Client(
        base_url="https://api.kallfi.com", transport=httpx.MockTransport(handler)
    ) as client:
        sdk = Kallfi(api_key="secret", http_client=client)
        params = {name: "resource/a" for name in re.findall(r"{([^}]+)}", operation["path"])}
        result = sdk.call(
            operation["operationId"],
            path_params=params,
            body={} if operation["requestBody"] else None,
            idempotency_key="one-intent",
        )
    assert result.data == (_PREVIEW if operation["responseKind"] == "image" else {"ok": True})
    assert len(seen) == 1
    assert seen[0].method == operation["method"]
    expected = operation["path"]
    for name in params:
        expected = expected.replace("{" + name + "}", "resource%2Fa")
    if operation["scope"] == "account":
        expected = "/api" + expected
        assert seen[0].url.host == "kallfi.com"
    else:
        assert seen[0].url.host == "api.kallfi.com"
    assert seen[0].url.raw_path == expected.encode()


def test_path_identifiers_cannot_escape_resource_route():
    with Kallfi(api_key="secret") as sdk:
        with pytest.raises(ValueError, match="dot segments"):
            sdk.call("getSoul", path_params={"soul_id": ".."})
        with pytest.raises(ValueError, match="dot segments"):
            sdk.souls.retrieve(".")


def test_idempotency_runtime_limit_without_dispatch():
    seen = []

    def handler(request):
        seen.append(request)
        return httpx.Response(202, json={"ok": True})

    with httpx.Client(
        base_url="https://api.kallfi.com", transport=httpx.MockTransport(handler)
    ) as client:
        sdk = Kallfi(api_key="secret", http_client=client)
        sdk.call("createPost", body={}, idempotency_key="a" * 128)
        assert seen[0].headers["Idempotency-Key"] == "a" * 128
        with pytest.raises(ValueError, match="128"):
            sdk.call("createPost", body={}, idempotency_key="a" * 129)
        assert len(seen) == 1


@pytest.mark.parametrize(
    "response",
    [
        httpx.Response(404, json={"error": "missing"}),
        httpx.Response(200, text="<html>old server</html>"),
        httpx.Response(200, json={"protocolVersion": 0}),
        httpx.Response(200, json={**_WORKSPACE_CAPABILITY, "protocolVersion": True}),
        httpx.Response(302, headers={"location": "https://attacker.example"}),
        httpx.Response(200, json={**_WORKSPACE_CAPABILITY, "selectorHeader": "wrong"}),
    ],
)
def test_unsupported_workspace_discovery_never_dispatches_operation(response):
    seen = []

    def handler(request):
        seen.append(request)
        assert request.url.path == "/v1/capabilities"
        assert "authorization" not in request.headers
        assert "x-kallfi-workspace-id" not in request.headers
        assert "idempotency-key" not in request.headers
        assert "cookie" not in request.headers
        return response

    with httpx.Client(
        base_url="https://api.kallfi.com",
        cookies={"session": "private"},
        auth=("private", "password"),
        transport=httpx.MockTransport(handler),
    ) as client:
        sdk = Kallfi(
            api_key="secret",
            workspace_id="00000000-0000-4000-8000-000000000001",
            http_client=client,
        )
        with pytest.raises(WorkspaceUnsupportedError) as caught:
            sdk.call("createSoul", body={}, idempotency_key="one")
        assert caught.value.code == "workspace_capability_unsupported"
        assert len(seen) == 1
        with pytest.raises(WorkspaceUnsupportedError):
            sdk.souls.retrieve("soul_one")
        assert len(seen) == 2


def test_async_workspace_capability_is_fresh_and_exempts_personal():
    async def scenario():
        seen = []

        async def handler(request):
            seen.append(request)
            if request.url.path == "/v1/capabilities":
                assert "authorization" not in request.headers
                assert "x-kallfi-workspace-id" not in request.headers
                return httpx.Response(200, json=_WORKSPACE_CAPABILITY)
            return httpx.Response(200, json={"ok": True})

        async with httpx.AsyncClient(
            base_url="https://api.kallfi.com", transport=httpx.MockTransport(handler)
        ) as client:
            sdk = AsyncKallfi(
                api_key="secret",
                workspace_id="00000000-0000-4000-8000-000000000001",
                http_client=client,
            )
            await sdk.call("createSoul", body={}, idempotency_key="one")
            await sdk.call("getSoul", path_params={"soul_id": "soul_one"})
            assert [r.url.path for r in seen] == [
                "/v1/capabilities",
                "/v1/souls",
                "/v1/capabilities",
                "/v1/souls/soul_one",
            ]
            personal = AsyncKallfi(api_key="secret", http_client=client)
            await personal.call("getSoul", path_params={"soul_id": "soul_one"})
            assert seen[-1].url.path == "/v1/souls/soul_one"
            assert len(seen) == 5
            assert "x-kallfi-workspace-id" not in seen[-1].headers
            assert "x-kallfi-workspace-id" not in client.headers

    asyncio.run(scenario())


def test_async_old_server_and_network_failure_never_dispatch_operation():
    async def scenario():
        for failure in ("old", "timeout"):
            seen = []

            async def handler(request):
                seen.append(request)
                assert request.url.path == "/v1/capabilities"
                if failure == "timeout":
                    raise httpx.ReadTimeout("discovery timeout")
                return httpx.Response(404, json={"error": "missing"})

            async with httpx.AsyncClient(
                base_url="https://api.kallfi.com", transport=httpx.MockTransport(handler)
            ) as client:
                sdk = AsyncKallfi(
                    api_key="secret",
                    workspace_id="00000000-0000-4000-8000-000000000001",
                    http_client=client,
                )
                with pytest.raises(WorkspaceUnsupportedError):
                    await sdk.call("createSoul", body={}, idempotency_key="one")
                assert len(seen) == 1

    asyncio.run(scenario())


@pytest.mark.parametrize("size", [4096, 4097])
def test_capability_body_limit_matches_typescript(size):
    payload = json.dumps(_WORKSPACE_CAPABILITY).encode()
    payload += b" " * (size - len(payload))
    seen = []

    def handler(request):
        seen.append(request)
        if request.url.path == "/v1/capabilities":
            return httpx.Response(
                200, content=payload, headers={"content-type": "application/json"}
            )
        return httpx.Response(200, json={"ok": True})

    with httpx.Client(
        base_url="https://api.kallfi.com", transport=httpx.MockTransport(handler)
    ) as client:
        sdk = Kallfi(
            api_key="secret",
            workspace_id="00000000-0000-4000-8000-000000000001",
            http_client=client,
        )
        if size == 4097:
            with pytest.raises(WorkspaceUnsupportedError, match="too large"):
                sdk.call("createSoul", body={}, idempotency_key="one")
            assert len(seen) == 1
        else:
            sdk.call("createSoul", body={}, idempotency_key="one")
            assert len(seen) == 2


def test_async_deadline_cancels_discovery_without_operation_dispatch():
    from kallfi import KallfiTimeoutError

    async def scenario():
        seen = []

        async def handler(request):
            seen.append(request)
            assert request.url.path == "/v1/capabilities"
            await asyncio.sleep(1)
            return httpx.Response(200, json=_WORKSPACE_CAPABILITY)

        async with httpx.AsyncClient(
            base_url="https://api.kallfi.com", transport=httpx.MockTransport(handler)
        ) as client:
            sdk = AsyncKallfi(
                api_key="secret",
                timeout=0.01,
                workspace_id="00000000-0000-4000-8000-000000000001",
                http_client=client,
            )
            with pytest.raises(KallfiTimeoutError):
                await sdk.call("createSoul", body={}, idempotency_key="one")
            assert len(seen) == 1

    asyncio.run(scenario())


def test_sync_discovery_consumes_operation_timeout_budget():
    import time

    from kallfi import KallfiTimeoutError

    seen = []

    def handler(request):
        seen.append(request)
        assert request.url.path == "/v1/capabilities"
        time.sleep(0.02)
        return httpx.Response(200, json=_WORKSPACE_CAPABILITY)

    with httpx.Client(
        base_url="https://api.kallfi.com", transport=httpx.MockTransport(handler)
    ) as client:
        sdk = Kallfi(
            api_key="secret",
            timeout=0.01,
            workspace_id="00000000-0000-4000-8000-000000000001",
            http_client=client,
        )
        with pytest.raises(KallfiTimeoutError):
            sdk.call("createSoul", body={}, idempotency_key="one")
        assert len(seen) == 1


def test_legacy_acr_alias_and_default_use_same_surface_live_scope_origins():
    for domain, surface in (("com", "nsfw-disabled"), ("red", "nsfw-enabled")):
        for legacy in (False, True):
            seen = []
            base = f"https://acr.kallfi.{domain}" if legacy else f"https://api.kallfi.{domain}"

            def handler(request):
                seen.append(str(request.url))
                return httpx.Response(503, json={"error": {"code": "fixture_failure"}})

            with httpx.Client(base_url=base, transport=httpx.MockTransport(handler)) as client:
                sdk = Kallfi(
                    api_key="fixture-no-network", surface=surface,
                    base_url=base if legacy else None, http_client=client,
                )
                with pytest.raises(KallfiAPIError, match="503"):
                    sdk.call("getAccountCreatorPlan", body={}, idempotency_key="fixture")
                with pytest.raises(KallfiAPIError, match="503"):
                    sdk.call("getSoul", path_params={"soul_id": "soul_fixture"})
            assert seen == [
                f"https://kallfi.{domain}/api/v1/account/actions/getAccountCreatorPlan",
                f"https://api.kallfi.{domain}/v1/souls/soul_fixture",
            ]
        workspace_id = "00000000-0000-4000-8000-000000000001"
        legacy_origin = f"https://acr.kallfi.{domain}"
        team_calls = []

        def team_handler(request):
            team_calls.append(str(request.url))
            if request.url.path == "/v1/capabilities":
                assert "authorization" not in request.headers
                assert "x-kallfi-workspace-id" not in request.headers
                return httpx.Response(200, json=_WORKSPACE_CAPABILITY)
            assert request.headers["x-kallfi-workspace-id"] == workspace_id
            return httpx.Response(200, json={"ok": True})

        with httpx.Client(
            base_url=legacy_origin, transport=httpx.MockTransport(team_handler)
        ) as client:
            sdk = Kallfi(
                api_key="fixture", base_url=legacy_origin, surface=surface,
                workspace_id=workspace_id, http_client=client,
            )
            sdk.call("getSoul", path_params={"soul_id": "soul_fixture"})

        async def verify_team():
            async with httpx.AsyncClient(
                base_url=legacy_origin, transport=httpx.MockTransport(team_handler)
            ) as client:
                sdk = AsyncKallfi(
                    api_key="fixture", base_url=legacy_origin, surface=surface,
                    workspace_id=workspace_id, http_client=client,
                )
                await sdk.call("getSoul", path_params={"soul_id": "soul_fixture"})

        asyncio.run(verify_team())
        assert team_calls == [
            f"https://api.kallfi.{domain}/v1/capabilities",
            f"https://api.kallfi.{domain}/v1/souls/soul_fixture",
        ] * 2


def test_exact_webp_preview_sync_and_async_respects_binary_bounds_and_json_errors():
    image = _PREVIEW
    oversized_frame = image[:26] + (1025).to_bytes(2, 'little') + image[28:]
    fixtures = [
        (200, "image/webp", image, None),
        (200, "image/webp", base64.b64decode(
            "UklGRlIAAABXRUJQVlA4WAoAAAAQAAAAAQAAAQAAQUxQSAUAAAAAZP//ZABWUDggJgAAAJABAJ0B"
            "KgIAAgACADQlmAJ0ugADmAD+91kv6uxPhQgn18AU8SAA"
        ), None),
        (200, "image/webp", base64.b64decode(
            "UklGRiAAAABXRUJQVlA4TBQAAAAvAUAAEA8wMkMxZCfbjEOsQET/Iw=="
        ), None),
        (200, "image/png", image, KallfiTransportError),
        (200, "application/json", b"{}", KallfiTransportError),
        (200, "image/webp", b"not-a-webp", KallfiTransportError),
        (200, "image/webp", oversized_frame, KallfiTransportError),
        (200, "image/webp", bytes(1_048_577), KallfiTransportError),
        (403, "application/json", b'{"error":{"code":"forbidden"}}', KallfiAPIError),
    ]
    body = {"query": {"draftId": "fixture-draft", "assetId": "fixture-asset", "epoch": "1"}}
    for status, mime, content, error_type in fixtures:
        seen = []

        def handler(request):
            seen.append(str(request.url))
            assert request.headers["accept"] == "image/webp, application/json"
            return httpx.Response(status, content=content, headers={"content-type": mime})

        with httpx.Client(
            base_url="https://acr.kallfi.com", transport=httpx.MockTransport(handler)
        ) as client:
            sdk = Kallfi(api_key="fixture", base_url="https://acr.kallfi.com", http_client=client)
            if error_type:
                with pytest.raises(error_type) as caught:
                    sdk.call("getAccountSoulLookPreview", body=body, idempotency_key="fixture")
                if isinstance(caught.value, KallfiAPIError):
                    assert caught.value.code == "forbidden"
            else:
                result = sdk.call("getAccountSoulLookPreview", body=body, idempotency_key="fixture")
                assert result.data == content
                assert result.content_type == "image/webp"

        async def verify_async():
            async with httpx.AsyncClient(
                base_url="https://acr.kallfi.com", transport=httpx.MockTransport(handler)
            ) as client:
                sdk = AsyncKallfi(
                    api_key="fixture", base_url="https://acr.kallfi.com", http_client=client
                )
                if error_type:
                    with pytest.raises(error_type) as caught:
                        await sdk.call(
                            "getAccountSoulLookPreview", body=body, idempotency_key="fixture"
                        )
                    if isinstance(caught.value, KallfiAPIError):
                        assert caught.value.code == "forbidden"
                else:
                    result = await sdk.call(
                        "getAccountSoulLookPreview", body=body, idempotency_key="fixture"
                    )
                    assert result.data == content
                    assert result.content_type == "image/webp"

        asyncio.run(verify_async())
        assert seen == ["https://kallfi.com/api/v1/account/actions/getAccountSoulLookPreview"] * 2


def test_current_retail_quote_models_and_transport_retain_exact_quote_locator():
    from kallfi.models import ProductGeneratePricingRequest, ProductGenerateRequest

    pricing_id = "f4711975-a61a-4ab8-a80c-23bf7e222a21"
    launch_id = "e9e4d466-31ec-46d9-af1e-280859a1aab1"
    quote_id = "6cbd69fe-3521-4f67-af2e-27d1c12158c7"
    inputs = {
        "version": 3,
        "outputOwner": {"entityId": None},
        "prompt": "A synthetic fixture scene",
        "controls": {"modality": "image", "quality": "regular", "durationSeconds": None},
        "references": [],
        "postMode": "draft",
        "anatomyAssist": False,
    }
    pricing_model = ProductGeneratePricingRequest.model_validate(inputs)
    assert pricing_model.postMode.value == "draft"
    calls = []

    def handler(request):
        calls.append((
            request.url.path, request.headers["idempotency-key"], json.loads(request.content)
        ))
        if len(calls) == 1:
            return httpx.Response(200, json={
                "retailConsentQuoteId": quote_id, "pricingActionId": pricing_id,
                "upfrontPricingAuthorization": None, "expectedCommercialCommitment": None,
            })
        return httpx.Response(202, json={"status": "queued"})

    with httpx.Client(
        base_url="https://api.kallfi.com", transport=httpx.MockTransport(handler)
    ) as client:
        sdk = Kallfi(api_key="fixture", http_client=client)
        quote = sdk.call("preparePostGeneration", body=inputs, idempotency_key=pricing_id).data
        launch = dict(inputs, retailConsentQuoteId=quote["retailConsentQuoteId"],
                      pricingActionId=quote["pricingActionId"])
        model = ProductGenerateRequest.model_validate(launch)
        assert str(model.retailConsentQuoteId) == quote_id
        assert str(model.pricingActionId) == pricing_id
        sdk.call("generatePost", body=launch, idempotency_key=launch_id)
    assert calls == [
        ("/api/v1/posts/generation-pricing", pricing_id, inputs),
        ("/api/v1/posts/generations", launch_id, launch),
    ]


def test_finite_post_attachment_webp_sync_and_async_on_both_surfaces():
    body = {"query": {"id": "f4711975-a61a-4ab8-a80c-23bf7e222a21",
                      "position": "0", "asset": "e9e4d466-31ec-46d9-af1e-280859a1aab1"}}
    for domain, surface in (("com", "nsfw-disabled"), ("red", "nsfw-enabled")):
        calls = []

        def handler(request):
            calls.append(str(request.url))
            assert request.headers["accept"] == "image/webp, application/json"
            assert json.loads(request.content) == body
            if len(calls) % 2:
                return httpx.Response(200, content=_PREVIEW, headers={"content-type": "image/webp"})
            return httpx.Response(403, json={"error": {"code": "forbidden"}})

        with httpx.Client(base_url=f"https://api.kallfi.{domain}",
                          transport=httpx.MockTransport(handler)) as client:
            sdk = Kallfi(api_key="fixture", surface=surface, http_client=client)
            result = sdk.call("getAccountPostAttachmentImage", body=body, idempotency_key="fixture")
            assert result.data == _PREVIEW
            with pytest.raises(KallfiAPIError) as caught:
                sdk.call("getAccountPostAttachmentImage", body=body, idempotency_key="fixture")
            assert caught.value.code == "forbidden"

        async def verify_async():
            async with httpx.AsyncClient(base_url=f"https://api.kallfi.{domain}",
                                         transport=httpx.MockTransport(handler)) as client:
                sdk = AsyncKallfi(api_key="fixture", surface=surface, http_client=client)
                result = await sdk.call("getAccountPostAttachmentImage", body=body,
                                        idempotency_key="fixture")
                assert result.data == _PREVIEW
                with pytest.raises(KallfiAPIError) as caught:
                    await sdk.call("getAccountPostAttachmentImage", body=body,
                                   idempotency_key="fixture")
                assert caught.value.code == "forbidden"

        asyncio.run(verify_async())
        expected = f"https://kallfi.{domain}/api/v1/account/actions/getAccountPostAttachmentImage"
        assert calls == [expected] * 4


@pytest.mark.parametrize("source_type", ["uploaded_asset", "media_asset"])
@pytest.mark.parametrize("selection", [
    {"kind": "window", "startMillis": 1000, "endMillis": 6000},
    {"kind": "frame", "frameTimeSeconds": 1.5},
    None,
])
def test_video_reference_selection_preserved_in_typed_requests(source_type, selection):
    from kallfi.models import (
        PrepareAccountPostGenerationReferencesRequest,
        ProductGeneratePricingRequest,
        ProductGenerateRequest,
    )

    asset_id = "f4711975-a61a-4ab8-a80c-23bf7e222a21"
    upload_id = "e9e4d466-31ec-46d9-af1e-280859a1aab1"
    request_id = "6cbd69fe-3521-4f67-af2e-27d1c12158c7"
    source = {"type": source_type, "assetId": asset_id}
    if source_type == "uploaded_asset":
        source.update(pendingUploadId=upload_id, mediaType="video")
    if selection is not None:
        source["videoSelection"] = selection
    references = [{"id": "draft-reference", "source": source}]
    image = selection is not None and selection["kind"] == "frame"
    inputs = {
        "version": 3,
        "outputOwner": {"entityId": None},
        "prompt": "Synthetic reference fixture",
        "controls": {
            "modality": "image" if image else "video",
            "quality": "regular",
            "durationSeconds": None if image else 5,
        },
        "references": references,
        "postMode": "draft",
    }
    preflight = {"body": {"version": 1, "references": references}}
    launch = dict(inputs, retailConsentQuoteId=upload_id, pricingActionId=asset_id)
    refusal_code = (
        "generation_reference_preflight_selection_invalid" if selection is None
        else "generation_reference_preflight_stale"
    )
    bodies = []

    def handler(request):
        bodies.append(json.loads(request.content))
        if len(bodies) == 3:
            return httpx.Response(409, headers={"x-request-id": request_id}, json={
                "error": {"code": refusal_code, "request_id": "stale-id"},
            })
        return httpx.Response(200, json={})

    with httpx.Client(
        base_url="https://api.kallfi.com", transport=httpx.MockTransport(handler)
    ) as client:
        sdk = Kallfi(api_key="fixture-secret", http_client=client)
        sdk.call(
            "prepareAccountPostGenerationReferences",
            body=PrepareAccountPostGenerationReferencesRequest.model_validate(preflight),
            idempotency_key=asset_id,
        )
        sdk.call(
            "preparePostGeneration", body=ProductGeneratePricingRequest.model_validate(inputs),
            idempotency_key=upload_id,
        )
        with pytest.raises(KallfiAPIError) as caught:
            sdk.call("generatePost", body=ProductGenerateRequest.model_validate(launch),
                     idempotency_key=request_id)
        error = caught.value
        assert (error.status, error.code, error.request_id) == (
            409, refusal_code, request_id,
        )
    assert bodies == [preflight, inputs, launch]
