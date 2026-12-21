import test from "node:test";
import assert from "node:assert/strict";
import { Kallfi, KALLFI_OPERATIONS } from "../dist/index.js";

const entityId = "018f3f2a-0000-7000-8000-000000000002";
const action = "018f3f2a-0000-7000-8000-000000000001";

for (const [surface, domain] of [["nsfw-disabled", "com"], ["nsfw-enabled", "red"]]) {
  test(`${domain} canonical Account reads stay Personal and preserve typed payloads`, async () => {
    const rows = [
      ["getAccountGemWallet", {}, { walletSurface: surface, balance: 12, realGems: 10, bonusGems: 2, spendFrozen: false }],
      ["getAccountSoulAppearance", { query: { entityId } }, { entityId, appearance: { eyeColor: "brown" } }],
      ["getAccountGenerationCapabilities", {}, { webSurface: surface, imageQualities: ["regular"], video: [{ quality: "regular", identityMode: "generic", durationsSeconds: [5, 6, 12] }] }],
    ];
    let calls = 0;
    const sdk = new Kallfi({ apiKey: "fixture", surface, fetch: async (url, init) => {
      const [id, input, payload] = rows[calls++];
      assert.equal(String(url), `https://kallfi.${domain}/api/v1/account/actions/${id}`);
      assert.equal(init.method, "POST");
      assert.equal(init.headers["Idempotency-Key"], action);
      assert.equal(init.headers["X-Kallfi-Workspace-ID"], undefined);
      assert.deepEqual(JSON.parse(init.body), input);
      return new Response(JSON.stringify(payload), { status: 200, headers: { "content-type": "application/json" } });
    }});
    for (const [id, input, payload] of rows) {
      assert.equal(KALLFI_OPERATIONS[id].readOnly, true);
      assert.equal(KALLFI_OPERATIONS[id].scope, "account");
      assert.equal(KALLFI_OPERATIONS[id].idempotencyRequired, true);
      const result = await sdk.operation(id, { body: input }, { idempotencyKey: action });
      assert.deepEqual(result.data, payload);
    }
    assert.equal(calls, rows.length);
  });
}
