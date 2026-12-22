import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Kallfi, KallfiApiError, KallfiNetworkError } from '../dist/client.js';
import { KALLFI_OPERATIONS } from '../dist/operations.js';
const previewBytes = Buffer.from('UklGRjIAAABXRUJQVlA4ICYAAACQAQCdASoCAAIAAgA0JZgCdLoAA5gA/vdZL+rsT4UIJ9fAFPEgAA==', 'base64');
const json=()=>new Response('{}',{status:200,headers:{'content-type':'application/json'}});
test('all canonical operations dispatch generated method/path/body only through detailed transport',async()=>{
 const canonical=JSON.parse(readFileSync(new URL('../openapi/openapi.v1.json',import.meta.url),'utf8')) as {paths:Record<string,Record<string,{operationId?:string}>>};
 const ids=Object.values(canonical.paths).flatMap(item=>Object.values(item).flatMap(operation=>operation.operationId?[operation.operationId]:[]));
 assert.equal(new Set(ids).size,ids.length);
 assert.deepEqual(Object.keys(KALLFI_OPERATIONS).sort(),ids.sort());
 for(const [operationId,operation] of Object.entries(KALLFI_OPERATIONS)){
  const calls:Array<{url:string;init:RequestInit}>=[];
  const client=new Kallfi({apiKey:'private-fixture',fetch:async(url,init)=>{calls.push({url:String(url),init:init!});return operation.responseKind === 'image' ? new Response(previewBytes, {headers:{'content-type':'image/webp'}}) : json();}});
  const path=Object.fromEntries(operation.pathParameters.map(parameter=>[parameter.name,parameter.name==='soul_id'?'soul_owned':'op_owned']));
  const args={...(Object.keys(path).length?{path}:{}),...(operation.bodyRequired?{body:{fixture:true}}:{})};
  const result=await client.operation(operationId as keyof typeof KALLFI_OPERATIONS,args,{idempotencyKey:'fixed-intent'});
  assert.equal(result.status,200);assert.equal(calls.length,1);
  assert.equal(calls[0]!.init.method,operation.method);assert.equal(calls[0]!.init.redirect,'manual');
  let expected:string=operation.path;for(const [name,value] of Object.entries(path))expected=expected.replace(`{${name}}`,encodeURIComponent(value));
  assert.equal(calls[0]!.url,(operation.scope === 'account' ? 'https://kallfi.com/api' : 'https://api.kallfi.com')+expected);
  if(operation.bodyRequired)assert.equal(calls[0]!.init.body,JSON.stringify({fixture:true}));
  if(operation.method!=='GET')assert.equal((calls[0]!.init.headers as Record<string,string>)['Idempotency-Key'],'fixed-intent');
 }
});
test('account operation rejects configured workspace without fetch while workspace operation retains single selector',async()=>{
 let calls=0;const client=new Kallfi({apiKey:'private-fixture',workspaceId:'00000000-0000-4000-8000-000000000001',fetch:async(url)=>{if(String(url).endsWith('/v1/capabilities'))return new Response(JSON.stringify({protocolVersion:1,workspaceSelection:'account-principal-v1',selectorHeader:'X-Kallfi-Workspace-ID',omittedWorkspace:'personal',explicitWorkspaceScopes:['organization-runtime'],accountOperationWorkspace:'personal-only'}),{headers:{'content-type':'application/json'}});calls++;return json();}});
 await assert.rejects(()=>client.operation('getAccountSoul',{body:{}},{idempotencyKey:'fixed'}),TypeError);assert.equal(calls,0);
 await client.operation('getSoul',{path:{soul_id:'soul_owned'}});assert.equal(calls,1);
});
test('operation boundaries reject unknown args/query/path/missing required body or path before fetch',async()=>{
 let calls=0;const client=new Kallfi({apiKey:'private-fixture',fetch:async()=>{calls++;return json();}});
 for(const invoke of [
  ()=>client.operation('unknown' as never),()=>client.operation('getSoul'),
  ()=>client.operation('getSoul',{path:{soul_id:'soul_owned',other:'x'}}),
  ()=>client.operation('getSoul',{path:{soul_id:'soul_owned'},query:{unknown:'x'}}),
  ()=>client.operation('createSoul',{}, {idempotencyKey:'fixed'}),
  ()=>client.operation('getSoul',{path:{soul_id:'soul_owned'},body:{}}),
  ()=>client.operation('getSoul',{...{headers:{workspace:'x'}},path:{soul_id:'soul_owned'}}),
 ])await assert.rejects(invoke,TypeError);
 assert.equal(calls,0);
});
test('exact and repeatedly encoded dot traversal rejects across operation, legacy helper and direct transport before normalization',async()=>{
 let calls=0;const client=new Kallfi({apiKey:'private-fixture',fetch:async()=>{calls++;return json();}});
 for(const value of ['.','..','%2e','%2e%2e','%252e%252e','prefix/../secret','prefix%2f%2e%2e%2fsecret','prefix\\..\\secret']){
  await assert.rejects(()=>client.operation('getSoul',{path:{soul_id:value}}),TypeError);
  assert.throws(()=>client.souls.retrieve(value),TypeError);
 }
 for(const path of ['/v1/souls/../account','/v1/souls/%2e%2e/account','/v1/souls/%252e%252e/account'])await assert.rejects(()=>client.requestDetailed('GET',path),TypeError);
 assert.equal(calls,0);
});
test('canonical idempotency boundary accepts128 and rejects129 before fetch',async()=>{
 let calls=0;const client=new Kallfi({apiKey:'private-fixture',fetch:async()=>{calls++;return json();}});
 await client.operation('getAccountSoul',{body:{}},{idempotencyKey:'a'.repeat(128)});assert.equal(calls,1);
 await assert.rejects(()=>client.operation('getAccountSoul',{body:{}},{idempotencyKey:'a'.repeat(129)}),TypeError);assert.equal(calls,1);
});
test('synchronous custom-fetch abort plus rejecting promise is observed with no unhandled rejection',async()=>{
 const signal=new AbortController();const unhandled:unknown[]=[];const listener=(reason:unknown)=>unhandled.push(reason);process.on('unhandledRejection',listener);
 try{
  const client=new Kallfi({apiKey:'private-fixture',fetch:()=>{signal.abort();return Promise.reject(new Error('private transport value'));}});
  await assert.rejects(()=>client.requestDetailed('GET','/v1/operations/op',{signal:signal.signal}),KallfiNetworkError);
  await new Promise(resolve=>setTimeout(resolve,0));assert.deepEqual(unhandled,[]);
 }finally{process.removeListener('unhandledRejection',listener);}
});

test('legacy ACR origins and defaults dispatch each operation scope to its same-surface live host', async () => {
  for (const domain of ['com', 'red']) {
    for (const legacy of [false, true]) {
      const calls: string[] = [];
      const client = new Kallfi({
        apiKey: 'fixture-no-network',
        surface: domain === 'com' ? 'nsfw-disabled' : 'nsfw-enabled',
        ...(legacy ? { baseUrl: `https://acr.kallfi.${domain}` } : {}),
        fetch: async url => {
          calls.push(String(url));
          return new Response('{"error":{"code":"fixture_failure"}}', {status: 503, headers: {'content-type': 'application/json'}});
        },
      });
      await assert.rejects(client.operation('getAccountCreatorPlan', {body: {}}, {idempotencyKey: 'fixture'}), KallfiApiError);
      await assert.rejects(client.operation('getSoul', {path: {soul_id: 'soul_fixture'}}), KallfiApiError);
      assert.deepEqual(calls, [
        `https://kallfi.${domain}/api/v1/account/actions/getAccountCreatorPlan`,
        `https://api.kallfi.${domain}/v1/souls/soul_fixture`,
      ]);
    }
    const workspaceCalls: string[] = [];
    const workspaceId = '00000000-0000-4000-8000-000000000001';
    const team = new Kallfi({
      apiKey: 'fixture-no-network', surface: domain === 'com' ? 'nsfw-disabled' : 'nsfw-enabled',
      baseUrl: `https://acr.kallfi.${domain}`, workspaceId,
      fetch: async (url, init) => {
        workspaceCalls.push(String(url));
        const headers = init!.headers as Record<string, string>;
        if (String(url).endsWith('/v1/capabilities')) {
          assert.equal(headers.Authorization, undefined);
          assert.equal(headers['X-Kallfi-Workspace-ID'], undefined);
          return new Response(JSON.stringify({protocolVersion:1,workspaceSelection:'account-principal-v1',selectorHeader:'X-Kallfi-Workspace-ID',omittedWorkspace:'personal',explicitWorkspaceScopes:['organization-runtime'],accountOperationWorkspace:'personal-only'}), {headers:{'content-type':'application/json'}});
        }
        assert.equal(headers['X-Kallfi-Workspace-ID'], workspaceId);
        return json();
      },
    });
    await team.operation('getSoul', {path: {soul_id: 'soul_fixture'}});
    assert.deepEqual(workspaceCalls, [
      `https://api.kallfi.${domain}/v1/capabilities`,
      `https://api.kallfi.${domain}/v1/souls/soul_fixture`,
    ]);
  }
});

test('Soul preview accepts bounded WebP bytes and preserves JSON errors', async () => {
  const request = {body: {query: {draftId: 'fixture-draft', assetId: 'fixture-asset', epoch: '1'}}};
  const options = {idempotencyKey: 'fixture-preview'};
  const oversizedFrame = Buffer.from(previewBytes);
  oversizedFrame.writeUInt16LE(1025, 26);
  const fixtures = [
    {status: 200, mime: 'image/webp', body: previewBytes, expected: null},
    {status: 200, mime: 'image/webp', body: Buffer.from('UklGRlIAAABXRUJQVlA4WAoAAAAQAAAAAQAAAQAAQUxQSAUAAAAAZP//ZABWUDggJgAAAJABAJ0BKgIAAgACADQlmAJ0ugADmAD+91kv6uxPhQgn18AU8SAA', 'base64'), expected: null},
    {status: 200, mime: 'image/webp', body: Buffer.from('UklGRiAAAABXRUJQVlA4TBQAAAAvAUAAEA8wMkMxZCfbjEOsQET/Iw==', 'base64'), expected: null},
    {status: 200, mime: 'image/png', body: previewBytes, expected: 'invalid_image_response'},
    {status: 200, mime: 'application/json', body: '{}', expected: 'invalid_image_response'},
    {status: 200, mime: 'image/webp', body: new Uint8Array([0, 1, 2]), expected: 'invalid_image_response'},
    {status: 200, mime: 'image/webp', body: oversizedFrame, expected: 'invalid_image_response'},
    {status: 200, mime: 'image/webp', body: new Uint8Array(1_048_577), expected: 'response_too_large'},
    {status: 403, mime: 'application/json', body: '{"error":{"code":"forbidden"}}', expected: 'forbidden'},
  ];
  for (const fixture of fixtures) {
    let calls = 0;
    const client = new Kallfi({apiKey: 'fixture-no-network', fetch: async (url, init) => {
      calls++;
      assert.equal(String(url), 'https://kallfi.com/api/v1/account/actions/getAccountSoulLookPreview');
      assert.equal((init!.headers as Record<string, string>).Accept, 'image/webp, application/json');
      return new Response(fixture.body, {status: fixture.status, headers: {'content-type': fixture.mime}});
    }});
    const result = client.operation<Uint8Array>('getAccountSoulLookPreview', request, options);
    if (fixture.expected) await assert.rejects(result, error => error instanceof KallfiApiError && error.code === fixture.expected);
    else assert.deepEqual((await result).data, new Uint8Array(fixture.body as Uint8Array));
    assert.equal(calls, 1);
  }
  const ordinary = new Kallfi({apiKey: 'fixture-no-network', fetch: async () => new Response(previewBytes, {headers: {'content-type': 'image/webp'}})});
  await assert.rejects(ordinary.operation('getAccountCreatorPlan', {body:{}}, options), error => error instanceof KallfiApiError && error.code === 'non_json_response');
});

test('current retail quote handoff keeps the original pricing UUID and a distinct launch UUID', async () => {
  const pricingActionId = 'f4711975-a61a-4ab8-a80c-23bf7e222a21';
  const launchActionId = 'e9e4d466-31ec-46d9-af1e-280859a1aab1';
  const retailConsentQuoteId = '6cbd69fe-3521-4f67-af2e-27d1c12158c7';
  const input = {
    version: 3,
    outputOwner: { entityId: null },
    prompt: 'A synthetic fixture scene',
    controls: { modality: 'image', quality: 'regular', durationSeconds: null },
    references: [],
    postMode: 'draft',
    anatomyAssist: false,
  } satisfies import('../dist/generated.js').ProductGeneratePricingRequest;
  const calls: Array<{url:string;key:string;body:unknown}> = [];
  const client = new Kallfi({apiKey:'fixture-no-network', fetch:async(url, init)=>{
    calls.push({url:String(url),key:(init!.headers as Record<string,string>)['Idempotency-Key']!,body:JSON.parse(init!.body as string)});
    return new Response(JSON.stringify(calls.length === 1 ? { retailConsentQuoteId, pricingActionId, upfrontPricingAuthorization:null, expectedCommercialCommitment:null } : { status:'queued' }), {headers:{'content-type':'application/json'}});
  }});
  const quote = await client.operation<{retailConsentQuoteId:string; pricingActionId:string}>('preparePostGeneration',{body:input},{idempotencyKey:pricingActionId});
  const launch = {...input, retailConsentQuoteId:quote.data.retailConsentQuoteId, pricingActionId:quote.data.pricingActionId} satisfies import('../dist/generated.js').ProductGenerateRequest;
  await client.operation('generatePost',{body:launch},{idempotencyKey:launchActionId});
  assert.deepEqual(calls, [
    {url:'https://kallfi.com/api/v1/posts/generation-pricing',key:pricingActionId,body:input},
    {url:'https://kallfi.com/api/v1/posts/generations',key:launchActionId,body:launch},
  ]);
});

test('finite Post attachment image operation uses the same bounded WebP transport on COM and RED', async () => {
  const id = 'f4711975-a61a-4ab8-a80c-23bf7e222a21';
  const asset = 'e9e4d466-31ec-46d9-af1e-280859a1aab1';
  const body = {query:{id,position:'0',asset}} satisfies import('../dist/generated.js').GetAccountPostAttachmentImageRequest;
  for (const [domain,surface] of [['com','nsfw-disabled'],['red','nsfw-enabled']] as const) {
    let calls=0;
    const client=new Kallfi({apiKey:'fixture-no-network',surface,fetch:async(url, init)=>{
      assert.equal(String(url),`https://kallfi.${domain}/api/v1/account/actions/getAccountPostAttachmentImage`);
      assert.equal((init!.headers as Record<string,string>).Accept,'image/webp, application/json');
      assert.deepEqual(JSON.parse(init!.body as string),body);
      return calls++===0 ? new Response(previewBytes,{headers:{'content-type':'image/webp'}})
        : new Response('{"error":{"code":"forbidden"}}',{status:403,headers:{'content-type':'application/json'}});
    }});
    const image=await client.operation<Uint8Array>('getAccountPostAttachmentImage',{body},{idempotencyKey:id});
    assert.deepEqual(image.data,new Uint8Array(previewBytes));
    await assert.rejects(client.operation('getAccountPostAttachmentImage',{body},{idempotencyKey:id}), error=>error instanceof KallfiApiError && error.code==='forbidden');
    assert.equal(calls,2);
  }
});

test('video references retain explicit frame or window and omission across all generation stages', async () => {
  const assetId = 'f4711975-a61a-4ab8-a80c-23bf7e222a21';
  const uploadId = 'e9e4d466-31ec-46d9-af1e-280859a1aab1';
  const requestId = '6cbd69fe-3521-4f67-af2e-27d1c12158c7';
  const uploaded = { type: 'uploaded_asset', assetId, pendingUploadId: uploadId, mediaType: 'video' } as const;
  const media = { type: 'media_asset', assetId } as const;
  for (const source of [uploaded, media]) {
    for (const selection of [
      { kind: 'window', startMillis: 1000, endMillis: 6000 },
      { kind: 'frame', frameTimeSeconds: 1.5 },
      undefined,
    ] as const) {
      const references = [{ id: 'draft-reference', source: {
        ...source, ...(selection === undefined ? {} : { videoSelection: selection }),
      } }] satisfies import('../dist/generated.js').CreatorGenerationReference[];
      const inputs = {
        version: 3,
        outputOwner: { entityId: null },
        prompt: 'Synthetic reference fixture',
        controls: selection?.kind === 'frame'
          ? { modality: 'image', quality: 'regular', durationSeconds: null }
          : { modality: 'video', quality: 'regular', durationSeconds: 5 },
        references, postMode: 'draft',
      } satisfies import('../dist/generated.js').ProductGeneratePricingRequest;
      const preflight = { body: { version: 1, references } } satisfies import('../dist/generated.js').PrepareAccountPostGenerationReferencesRequest;
      const launch = { ...inputs, retailConsentQuoteId: uploadId, pricingActionId: assetId } satisfies import('../dist/generated.js').ProductGenerateRequest;
      const refusalCode = selection === undefined
        ? 'generation_reference_preflight_selection_invalid'
        : 'generation_reference_preflight_stale';
      const bodies: unknown[] = [];
      const client = new Kallfi({ apiKey: 'fixture-secret', fetch: async (_url, init) => {
        bodies.push(JSON.parse(init!.body as string));
        return bodies.length === 3
          ? new Response(JSON.stringify({ error: { code: refusalCode, request_id: 'stale-id' } }), {
              status: 409, headers: { 'content-type': 'application/json', 'x-request-id': requestId },
            })
          : json();
      } });
      await client.operation('prepareAccountPostGenerationReferences', { body: preflight }, { idempotencyKey: assetId });
      await client.operation('preparePostGeneration', { body: inputs }, { idempotencyKey: uploadId });
      await assert.rejects(client.operation('generatePost', { body: launch }, { idempotencyKey: requestId }),
        error => error instanceof KallfiApiError && error.status === 409
          && error.code === refusalCode && error.requestId === requestId);
      assert.deepEqual(bodies, [preflight, inputs, launch]);
    }
  }
});
