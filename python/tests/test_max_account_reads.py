import httpx
import pytest
from pydantic import ValidationError

from kallfi import Kallfi
from kallfi.models import ProductGeneratePricingRequest

ENTITY = "018f3f2a-0000-7000-8000-000000000002"
ACTION = "018f3f2a-0000-7000-8000-000000000001"


@pytest.mark.parametrize("surface,domain", [("nsfw-disabled", "com"), ("nsfw-enabled", "red")])
def test_exact_personal_account_reads(surface, domain):
    calls = []
    operations = {
        "getAccountGemWallet": ({}, {"walletSurface": surface, "balance": 12}),
        "getAccountSoulAppearance": (
            {"query": {"entityId": ENTITY}}, {"entityId": ENTITY, "appearance": None},
        ),
        "getAccountGenerationCapabilities": ({}, {"webSurface": surface, "video": []}),
    }

    def handler(request):
        import json

        name = request.url.path.split("/")[-1]
        expected, response = operations[name]
        assert str(request.url) == f"https://kallfi.{domain}/api/v1/account/actions/{name}"
        assert request.method == "POST"
        assert request.headers["idempotency-key"] == ACTION
        assert "x-kallfi-workspace-id" not in request.headers
        assert json.loads(request.content) == expected
        calls.append(name)
        return httpx.Response(200, json=response)

    with httpx.Client(
        base_url=f"https://api.kallfi.{domain}", transport=httpx.MockTransport(handler)
    ) as client:
        sdk = Kallfi(api_key="fixture", surface=surface, http_client=client)
        for name, (payload, response) in operations.items():
            assert sdk.call(name, body=payload, idempotency_key=ACTION).data == response
    assert calls == list(operations)


@pytest.mark.parametrize("quality,duration", [("regular", 6), ("high", 12), ("low", 15)])
def test_generated_video_models_accept_exact_menu(quality, duration):
    payload = {
        "version": 2,
        "outputOwner": {"entityId": None},
        "prompt": "Fixture",
        "controls": {"modality": "video", "quality": quality, "durationSeconds": duration},
        "references": [],
    }
    assert ProductGeneratePricingRequest.model_validate(payload)
    payload["controls"] = {"modality": "video", "quality": "low", "durationSeconds": 6}
    with pytest.raises(ValidationError):
        ProductGeneratePricingRequest.model_validate(payload)
