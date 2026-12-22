# Kallfi JavaScript SDK

Typed, server-side JavaScript and TypeScript client for the Kallfi API. Supports the bundled canonical OpenAPI contract with generated request and response types.

## Install

Requires Node.js 20 or later.

```sh
npm install @kallfi/sdk
```

## Quickstart

Create an Account ACR key in Kallfi and keep it in your server environment as `KALLFI_API_KEY`. This example reads your Creator Plan; it does not create content or start a paid generation.

```ts
import { Kallfi } from "@kallfi/sdk";

const kallfi = new Kallfi({
  apiKey: process.env.KALLFI_API_KEY!,
  surface: "nsfw-disabled", // kallfi.com; use "nsfw-enabled" for kallfi.red
});

const result = await kallfi.operation("getAccountCreatorPlan", {
  body: { query: { historyLimit: "1" }, body: {} },
}, { idempotencyKey: crypto.randomUUID() });

console.log(result.status, result.data);
```

Use the key issued for the selected surface. Never put API keys in browser bundles, mobile apps, public repositories, or logs. Authorization, account eligibility, and pricing are enforced by Kallfi.

## Using the client

- `operation(operationId, arguments, options)` calls canonical operations with `path`, `query`, and `body` arguments. Responses expose `status`, `data`, and optional request metadata.
- `sourceAssets`, `souls`, and `operations` provide resource helpers. Request and response types are exported from `@kallfi/sdk`.
- Account operations use the current Personal account. An explicit `workspaceId` applies only to supported organization-resource operations; it is rejected for Account operations.
- Every transport POST requires a caller-owned idempotency key, including read-only Account actions. Keep the same intent and payload when reconciling an uncertain outcome. Never automatically repeat a paid action.
- `KALLFI_OPERATIONS` exposes the generated operation descriptors, including semantic `readOnly`, command scope and transport idempotency. `KALLFI_OPENAPI_SHA256` identifies the exact bundled contract.
- `KallfiApiError` exposes stable `status` and `code` fields. Network and timeout failures use `KallfiNetworkError` and `KallfiTimeoutError`.

## Documentation and support

[API reference and guides](https://developers.kallfi.com) · [RED API documentation](https://developers.kallfi.red) · [Python SDK](https://pypi.org/project/kallfi-sdk/)

For API access or account help, use the support options in Kallfi. Never include API keys in support messages.

## License

MIT. See [LICENSE](./LICENSE).

### Account API hosts

Account-scoped `operation()` calls use `https://kallfi.com/api/v1` or `https://kallfi.red/api/v1` by default. Legacy Enterprise resources default to `https://api.kallfi.com/v1` or `https://api.kallfi.red/v1`. The previously accepted `acr.kallfi.com` and `acr.kallfi.red` origins resolve to these live same-surface hosts according to command scope. An explicit registered live origin preserves the selected host. Selecting a main host admits Account operations only. Surface matching, caller-owned transport idempotency, disabled redirects and authoritative lifecycle state remain in force.

### Authorized image review

`operation<Uint8Array>("getAccountSoulLookPreview", ...)` and `operation<Uint8Array>("getAccountPostAttachmentImage", ...)` return authorized WebP review bytes and response metadata. Supply the exact canonical draft/asset preview query or Post attachment ID, physical position and asset, with a caller-owned idempotency UUID. The server owns access and content policy. These image operations accept successful static WebP responses bounded to 1 MiB and 1024 pixels per dimension; typed JSON API errors remain available through `KallfiApiError`. All remaining operations use JSON.

### Recover a pending action

`KallfiApiError.recovery` preserves validated canonical Message media pending or failed state, exact bound receipt/revision/conversation, and any phase-specific continuation key. Use the same retained stage with `getAccountMessageMediaPreparation` or the explicit prepare operation. A pending stage remains an API error until the native owner reports acceptance. The recovery property also carries canonical pricing reconfirmation and same-action replacement Message budget quotes, or bounded insufficient-Gems fields. Review refreshed terms before explicitly committing; the SDK does not automatically retry a mutation.

### Uploaded generation references

SDK 0.3.6 adds the Account reference-preflight operation. Use the canonical uploaded reference values from your upload flow:

```ts
const admission = await kallfi.operation("prepareAccountPostGenerationReferences", {
  body: { body: { version: 1, references: uploadedReferences } },
}, { idempotencyKey: crypto.randomUUID() });
```

Retain the returned receipt unchanged. A pending response is not accepted reference admission; use the canonical receipt read mode and wait for acceptance before requesting generation. This call does not launch generation. Availability requires the matching main API release.

For ordinary retail Post generation, keep the exact returned `retailConsentQuoteId` and `pricingActionId` from `preparePostGeneration`. Send both to `generatePost` with the same quoted generation inputs, including `postMode`, and a distinct launch idempotency UUID. Omit null legacy quote fields. The server verifies the quote, reference receipt and current commercial terms before admission.

### Video reference selections

Use the same canonical reference IDs, source locators and optional `videoSelection` in preflight, pricing and launch. Uploaded and media assets accept a frame (`kind: "frame"`, `frameTimeSeconds`) for image output or a window (`kind: "window"`, integer `startMillis` and `endMillis`) for video output. A window selects the full source when its duration is at most 5000 ms, or exactly 5000 ms for longer sources. Omission means the full canonical video clip only when it is at most 5000 ms. An omitted selection and an explicit window have distinct binding identities. Keep the original selection unchanged throughout preflight, pricing and generation.

A refusal preserves the finite API error code and authoritative `X-Request-Id` response header when present, for correlating the rejected request. A missing header falls back to a valid canonical error-envelope request ID.

### Pending reference receipt recovery

SDK 0.3.7 retains a narrowly typed `KallfiApiError.referencePreflight` on canonical HTTP 409 pending reference preparation. It contains only `referenceSafetyState: "pending"` and the validated version/package/fingerprint receipt. Preserve that locator and explicitly call the same operation in read mode with unchanged references and owner scope. Pending is not accepted admission, and the SDK never retries preparation or launches generation. Other error bodies, arbitrary details and malformed receipts remain excluded.


### Soul publication

Use the current persistent Soul wizard operations for Looks and Voice, then submit final display name, public handle, selected languages and authored Lore together through `promoteAccountSoul`. Final name, handle and Lore have no separate draft-save operation. The language-selection operation retains the canonical Voice/revision contract. `updateAccountSoulDetails`, `reviewAccountSoul` and `prepareAccountSoulEditSeed` are removed from the canonical operation catalog. Published Soul Lore editing remains supported. This source catalog change is not a package release or hosted execution proof.

The existing `npm run generate` owner also emits the Python operation manifest, so both clients retire the same command IDs from one canonical snapshot.

### Wallet, Soul appearance, and video capabilities

Use `getAccountGemWallet` with `{ body: {} }` for the Personal wallet on the
selected surface, `getAccountSoulAppearance` with `{ body: { query: { entityId } } }`
for the owned Soul's appearance, and `getAccountGenerationCapabilities` with
`{ body: {} }` for currently offered controls. Each read is a canonical Account
action over POST and requires a caller-owned UUID idempotency key.

Regular and High video allow exact whole seconds from 5 through 30, plus 45 or
60 where eligible. Low retains 5, 10, and 15 seconds. Always use the current
capabilities for the applicable quality and identity mode. A refusal with code
`generate_video_duration_not_supported` may carry validated `durationOptionsSeconds`
in `KallfiApiError.recovery`. These options are not an entitlement or a quote.
