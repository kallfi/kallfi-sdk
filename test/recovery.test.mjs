import test from "node:test";
import assert from "node:assert/strict";
import { Kallfi, KallfiApiError } from "../dist/index.js";

const action = "018f3f2a-0000-7000-8000-000000000001";
const room = "12f3b968-b723-4f12-8f53-9b2a87924ae3";
const draft = "018f3f2a-0000-7000-8000-000000000003";
const stage = "209e9d1a-f5da-48d4-8162-c8ec592ef5dc";
const attachment = "018f3f2a-0000-7000-8000-000000000005";
const entity = "018f3f2a-0000-7000-8000-000000000006";
const receipt = {
  version: 1,
  stageId: stage,
  bindingFingerprint: "a".repeat(64),
};
const messageInput = {
  query: { id: room },
  body: {
    version: 1,
    draftId: draft,
    bodyRevision: 1,
    body: "Synthetic fixture",
    media: [{ type: "image", assetId: attachment }],
  },
};
const pending = {
  mediaSafetyState: "pending",
  code: "message_media_preflight_pending",
  bodyRevision: 1,
  conversationId: room,
  phase: "interpretation_pending",
  continuationKey: `${attachment}:1`,
  receipt,
};
const secret = "fixture-secret-key";
const json = (body, status = 409) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
const errorOf = async (sdk, operation, body) => {
  try {
    await sdk.operation(operation, { body }, { idempotencyKey: action });
  } catch (error) {
    assert.ok(error instanceof KallfiApiError);
    return error;
  }
  assert.fail("Expected API error");
};

test("actual Message pending stage is recoverable on both surfaces and same read retains exact receipt", async () => {
  for (const [surface, domain] of [
    ["nsfw-disabled", "com"],
    ["nsfw-enabled", "red"],
  ]) {
    const calls = [];
    const sdk = new Kallfi({
      apiKey: secret,
      surface,
      fetch: async (url, init) => {
        calls.push({
          url: String(url),
          key: init.headers["Idempotency-Key"],
          body: JSON.parse(init.body),
        });
        if (calls.length === 1)
          return json({
            ...pending,
            rawProviderPayload: "discard",
            details: { secret },
            error: { code: pending.code, request_id: secret },
          });
        if (calls.length === 2)
          return json({
            ...pending,
            phase: "interpretation_processing",
            continuationKey: undefined,
          });
        return json(
          {
            mediaSafetyState: "accepted",
            receipt,
            bodyRevision: 1,
            conversationId: room,
          },
          200,
        );
      },
    });
    const prepared = await errorOf(
      sdk,
      "prepareAccountMessageMedia",
      messageInput,
    );
    assert.deepEqual(prepared.recovery, pending);
    assert.equal(prepared.request_id, undefined);
    assert.equal(prepared.details, undefined);
    assert.ok(!JSON.stringify(prepared).includes(secret));
    const retained = {
      ...messageInput,
      body: { ...messageInput.body, receipt: prepared.recovery.receipt },
    };
    const read = await errorOf(
      sdk,
      "getAccountMessageMediaPreparation",
      retained,
    );
    const { continuationKey: _key, ...waiting } = pending;
    assert.deepEqual(read.recovery, {
      ...waiting,
      phase: "interpretation_processing",
    });
    assert.equal(read.recovery.continuationKey, undefined);
    const accepted = await sdk.operation(
      "getAccountMessageMediaPreparation",
      { body: retained },
      { idempotencyKey: action },
    );
    assert.equal(accepted.data.mediaSafetyState, "accepted");
    assert.deepEqual(
      calls.map((c) => c.url),
      [
        `https://kallfi.${domain}/api/v1/account/actions/prepareAccountMessageMedia`,
        `https://kallfi.${domain}/api/v1/account/actions/getAccountMessageMediaPreparation`,
        `https://kallfi.${domain}/api/v1/account/actions/getAccountMessageMediaPreparation`,
      ],
    );
    assert.deepEqual(calls[1].body, retained);
    assert.deepEqual(calls[2].body, retained);
  }
});

test("Message recovery requires matching revision, room, stage, read fingerprint and finite phase", async () => {
  const retained = { ...messageInput, body: { ...messageInput.body, receipt } };
  const cases = [
    [{ ...pending, bodyRevision: 2 }, "getAccountMessageMediaPreparation", 409],
    [
      { ...pending, conversationId: entity },
      "getAccountMessageMediaPreparation",
      409,
    ],
    [
      { ...pending, receipt: { ...receipt, stageId: entity } },
      "getAccountMessageMediaPreparation",
      409,
    ],
    [
      {
        ...pending,
        receipt: { ...receipt, bindingFingerprint: "b".repeat(64) },
      },
      "getAccountMessageMediaPreparation",
      409,
    ],
    [
      { ...pending, receipt: { ...receipt, rawProviderPayload: secret } },
      "getAccountMessageMediaPreparation",
      409,
    ],
    [
      { ...pending, continuationKey: `${attachment}:1\n` },
      "getAccountMessageMediaPreparation",
      409,
    ],
    [
      { ...pending, phase: "accepted" },
      "getAccountMessageMediaPreparation",
      409,
    ],
    [
      { ...pending, continuationKey: "https://signed.example/private" },
      "getAccountMessageMediaPreparation",
      409,
    ],
    [pending, "getAccountCreatorPlan", 409],
    [pending, "getAccountMessageMediaPreparation", 403],
  ];
  for (const [payload, op, status] of cases) {
    const sdk = new Kallfi({
      apiKey: secret,
      fetch: async () => json({ ...payload, privateDetails: secret }, status),
    });
    const error = await errorOf(sdk, op, retained);
    assert.equal(error.recovery, undefined);
    assert.equal(error.details, undefined);
    assert.ok(!JSON.stringify(error).includes(secret));
  }
  const advanced = {
    ...pending,
    bodyRevision: 2,
    phase: "body_pending",
    continuationKey: `body:2:${"b".repeat(64)}`,
    receipt: { ...receipt, bindingFingerprint: "b".repeat(64) },
  };
  const sdk = new Kallfi({ apiKey: secret, fetch: async () => json(advanced) });
  const error = await errorOf(sdk, "prepareAccountMessageMedia", {
    ...retained,
    body: { ...retained.body, bodyRevision: 2 },
  });
  assert.deepEqual(error.recovery, advanced);
  const failed = {
    mediaSafetyState: "failed",
    code: "message_media_preflight_interpretation_refused",
    bodyRevision: 1,
    conversationId: room,
    receipt,
  };
  const failedSdk = new Kallfi({
    apiKey: secret,
    fetch: async () => json({ ...failed, private: secret }),
  });
  assert.deepEqual(
    (await errorOf(failedSdk, "getAccountMessageMediaPreparation", retained))
      .recovery,
    failed,
  );
});

const quote = {
  actionId: action,
  quoteId: attachment,
  entityId: entity,
  webSurface: "nsfw-disabled",
  messageCount: 50,
  configuredValueCents: 100,
  chargeValueCents: 100,
  visibleGems: 10,
  visibleGemHalfUnits: 20,
  termsVersion: 1,
  budgetVersion: 0,
  operationCostValueCents: 2,
  operationCostPolicyVersionId: "fixture-policy-version",
  gemValueVersionId: stage,
  gemValueVersion: 1,
  centsPerGemSnapshot: 10,
  roundingPolicy: { visible: "half_gem_ceil", charge: "round_half_up" },
  resolvedAt: "2026-12-19T18:00:00.000Z",
  expiresAt: "2026-12-19T18:01:00+00:00",
  dependencyFingerprint: "fixture-native-quote",
  maxMessageCount: 75000,
};
const budgetInput = { body: { entityId: entity, quote } };
const stale = {
  code: "pricing_stale",
  error: "pricing_stale",
  reason: "creator_fan_message_budget_quote_changed",
  requiresReconfirmation: true,
  nextFundingQuote: quote,
};

test("stale budget quote retains only bound safe exact replacement plus reconfirmation; insufficient is finite", async () => {
  const expected = {
    reason: stale.reason,
    requiresReconfirmation: true,
    nextFundingQuote: quote,
  };
  const sdk = new Kallfi({
    apiKey: secret,
    fetch: async () => json({ ...stale, message: secret, raw: secret }),
  });
  const error = await errorOf(
    sdk,
    "commitAccountSoulMessageBudget",
    budgetInput,
  );
  assert.deepEqual(error.recovery, expected);
  assert.ok(!JSON.stringify(error).includes(secret));
  for (const replacement of [
    { ...quote, actionId: room },
    { ...quote, entityId: room },
    { ...quote, webSurface: "nsfw-enabled" },
    { ...quote, messageCount: 100 },
    { ...quote, dependencyFingerprint: secret },
    { ...quote, roundingPolicy: { ...quote.roundingPolicy, private: secret } },
    { ...quote, private: secret },
  ]) {
    const rejected = new Kallfi({
      apiKey: secret,
      fetch: async () => json({ ...stale, nextFundingQuote: replacement }),
    });
    assert.deepEqual(
      (await errorOf(rejected, "commitAccountSoulMessageBudget", budgetInput))
        .recovery,
      { requiresReconfirmation: true, reason: stale.reason },
    );
  }
  const insufficient = new Kallfi({
    apiKey: secret,
    fetch: async () =>
      json(
        {
          code: "insufficient_gems",
          requiredGems: 10.5,
          bonusSpendPolicy: "real_only",
          raw: secret,
        },
        402,
      ),
  });
  assert.deepEqual(
    (await errorOf(insufficient, "commitAccountSoulMessageBudget", budgetInput))
      .recovery,
    { requiredGems: 10.5, bonusSpendPolicy: "real_only" },
  );
  const unknown = new Kallfi({
    apiKey: secret,
    fetch: async () =>
      json(
        {
          code: "unknown_error",
          requiredGems: 10.5,
          bonusSpendPolicy: "real_only",
          raw: secret,
        },
        402,
      ),
  });
  assert.equal(
    (await errorOf(unknown, "commitAccountSoulMessageBudget", budgetInput))
      .recovery,
    undefined,
  );
});


test("video duration refusal retains only bounded request-specific options", async () => {
  const body = { controls: { modality: "video", quality: "low", durationSeconds: 6 } };
  const options = [5, 10, 15];
  const scenarios = [
    ["preparePostGeneration", body, options, { durationOptionsSeconds: options }],
    ["generatePost", body, options, { durationOptionsSeconds: options }],
    ["preparePostGeneration", body, [5, 5], undefined],
    ["preparePostGeneration", body, [61], undefined],
    ["preparePostGeneration", body, [5.5], undefined],
    ["preparePostGeneration", body, ["5"], undefined],
    ["preparePostGeneration", { controls: { modality: "image" } }, options, undefined],
    ["getAccountGemWallet", {}, options, undefined],
  ];
  for (const [operation, input, returnedOptions, expected] of scenarios) {
    let calls = 0;
    const sdk = new Kallfi({ apiKey: secret, fetch: async (_url, init) => {
      calls++;
      assert.deepEqual(JSON.parse(init.body), input);
      return json({
        code: "generate_video_duration_not_supported",
        error: `Private payload ${secret}`,
        durationOptionsSeconds: returnedOptions,
      }, 400);
    }});
    const error = await errorOf(sdk, operation, input);
    assert.equal(error.status, 400);
    assert.equal(error.code, "generate_video_duration_not_supported");
    assert.deepEqual(error.recovery, expected);
    assert.equal(error.details, undefined);
    assert.ok(!JSON.stringify(error).includes(secret));
    assert.equal(calls, 1);
  }
});
