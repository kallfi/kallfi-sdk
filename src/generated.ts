/* eslint-disable */
// GENERATED FILE. Do not edit by hand; run `npm run generate`.
// OpenAPI snapshot SHA-256: 0fbd368d110684498320a77931d05fa632cff991655b7473f91a837c93f9c485

export interface ErrorResponse {
  "error": {
  "code": string;
  "message": string;
  "request_id": string;
  "details"?: {
  [key: string]: string;
};
};
}

export type SoulId = string;

export type OperationId = string;

export type SourceAssetId = string;

export type ExternalSoulId = string;

export type SoulKind = "human" | "creature";

export type SourceAssetType = "appearance_reference" | "content_style_reference" | "text_video_timeline";

export type WebSurface = "nsfw-disabled" | "nsfw-enabled";

export type Lifecycle = "draft" | "active" | "suspended" | "deleted";

export interface MediaDeclaration {
  "content_type": string;
  "byte_length": number;
  "sha256": string;
}

export interface RightsAttestation {
  "basis": "owned_or_licensed";
  "subject_consent": boolean;
}

export interface TimelineAnnotation {
  "request_at_ms": number;
  "behavior_start_ms": number;
  "behavior_end_ms": number;
  "user_request": string;
}

export interface SourceAssetCreateRequest {
  "type": SourceAssetType;
  "media": MediaDeclaration;
  "annotations"?: ReadonlyArray<TimelineAnnotation>;
  "rights_attestation": RightsAttestation;
}

export interface UploadTarget {
  "method": "PUT";
  "url": string;
  "expires_at": string;
  "headers"?: {
  [key: string]: string;
};
}

export type SourceAssetStatus = "upload_pending" | "validating" | "ready" | "rejected" | "expired";

export interface SourceAsset {
  "source_asset_id": SourceAssetId;
  "type": SourceAssetType;
  "status": SourceAssetStatus;
  "media": MediaDeclaration;
  "annotations"?: ReadonlyArray<TimelineAnnotation>;
  "rights_attestation": RightsAttestation;
  "upload": UploadTarget;
  "created_at": string;
}

export interface SoulCreateRequest {
  "external_soul_id": ExternalSoulId;
  "kind": SoulKind;
  "description": string;
  "source_asset_ids": ReadonlyArray<SourceAssetId>;
}

export interface SoulUpdateRequest {
  "expected_revision": number;
  "description"?: string;
}

export interface SoulCapabilities {
  "responses": boolean;
  "image_generation": boolean;
  "video_generation": boolean;
}

export interface Soul {
  "soul_id": SoulId;
  "external_soul_id": ExternalSoulId;
  "kind": SoulKind;
  "description": string;
  "lifecycle": Lifecycle;
  "revision": number;
  "source_asset_ids": ReadonlyArray<SourceAssetId>;
  "capabilities": SoulCapabilities;
  "created_at": string;
  "updated_at": string;
}

export interface ConversationMessage {
  "role": "user" | "assistant";
  "content": string;
}

export interface ResponseCreateRequest {
  "surface": WebSurface;
  "messages": ReadonlyArray<ConversationMessage>;
  "max_output_tokens"?: number;
}

export interface QuoteReference {
  "quote_id": string;
}

export interface GenerationCreateRequest {
  "surface": WebSurface;
  "kind": "image" | "video";
  "prompt": string;
  "quote_id": string;
  "duration_ms"?: number;
  "source_asset_ids"?: ReadonlyArray<SourceAssetId>;
}

export interface ResourceReference {
  "type": "source_asset" | "soul" | "response" | "generation";
  "id": string;
}

export type OperationKind = "source_asset_validation" | "soul_creation" | "soul_update" | "soul_response" | "image_generation" | "video_generation";

export type OperationStatus = "accepted" | "submitted" | "running" | "acceptance_unknown" | "succeeded" | "failed" | "canceled";

export interface OperationFailure {
  "code": string;
  "message": string;
  "retryable": boolean;
}

export interface OperationUsage {
  "reserved_gems": number;
  "consumed_gems": number;
  "released_gems": number;
}

export type MediaLocator = DirectImageLocator | ExpiringMediaLocator;

export interface DirectImageLocator {
  "kind": "image";
  "url": string;
}

export interface ExpiringMediaLocator {
  "kind": "image" | "video";
  "url": string;
  "expires_at": string;
}

export interface OperationOutput {
  "kind": "text" | "image" | "video";
  "text"?: string;
  "media"?: ReadonlyArray<MediaLocator>;
}

export interface OperationLinks {
  "self": string;
}

export interface OperationBase {
  "operation_id": OperationId;
  "status": OperationStatus;
  "resource"?: ResourceReference;
  "progress_percent"?: number;
  "quote"?: QuoteReference;
  "usage"?: OperationUsage;
  "failure"?: OperationFailure;
  "output"?: OperationOutput;
  "created_at": string;
  "updated_at": string;
  "links"?: OperationLinks;
}

export type SharedOperation = OperationBase & {
  "kind": "source_asset_validation" | "soul_creation" | "soul_update";
};

export type SurfaceOwnedOperation = OperationBase & {
  "kind": "soul_response" | "image_generation" | "video_generation";
  "surface": WebSurface;
};

export type Operation = SharedOperation | SurfaceOwnedOperation;

export interface OperationAcceptedResponse {
  "operation": Operation;
}

export interface SourceAssetAcceptedResponse {
  "source_asset": SourceAsset;
  "operation": Operation;
}

export interface SoulAcceptedResponse {
  "soul": Soul;
  "operation": Operation;
}

export interface SoulUpdateAcceptedResponse {
  "soul": Soul;
  "operation": Operation;
}

export type ProductActionIdempotencyKey = string;

export type ManagedProductSoulId = string;

export interface ProductSoulMonetizationRequest {
  "expectedProjectionRevision": string;
  "replacedSoulId"?: string | null;
}

export interface ProductSoulUnmonetizationRequest {
  "expectedProjectionRevision": string;
}

export type ProductSoulPublishRequest = Record<string, unknown>;

export interface ProductPostRequest {
  "caption": string;
  "mediaType": "image" | "video" | "mixed";
  "entityId": string | null;
  "mediaAttachments"?: ReadonlyArray<{
  "sourcePostId": string;
  "sourceAssetId"?: string;
  "mediaFitMode"?: "pad" | "crop";
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
} | {
  "mediaType": "image";
  "cloudflareImageId"?: string;
  "imageUrl"?: string;
  "pendingUploadId": string;
  "rawDimensions"?: Record<string, unknown>;
  "matteAnalysis"?: Record<string, unknown>;
  "mediaFitMode"?: "pad" | "crop";
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
} | {
  "mediaType": "video";
  "muxUploadId": string;
  "muxAssetId"?: string;
  "muxPlaybackId"?: string;
  "duration"?: number | null;
  "rawDimensions"?: Record<string, unknown>;
  "matteAnalysis"?: Record<string, unknown>;
  "mediaFitMode"?: "pad" | "crop";
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
}>;
  "imageAttachments"?: ReadonlyArray<{
  "mediaType"?: "image";
  "cloudflareImageId"?: string;
  "imageUrl"?: string;
  "pendingUploadId": string;
  "rawDimensions"?: Record<string, unknown>;
  "matteAnalysis"?: Record<string, unknown>;
  "mediaFitMode"?: "pad" | "crop";
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
}>;
  "mediaFitMode"?: "pad" | "crop";
  "muxUploadId"?: string;
  "muxAssetId"?: string;
  "muxPlaybackId"?: string;
  "duration"?: number | null;
  "rawDimensions"?: Record<string, unknown>;
  "matteAnalysis"?: Record<string, unknown>;
  "cloudflareImageId"?: string;
  "imageUrl"?: string;
  "pendingUploadId"?: string;
  "isPrivate"?: boolean;
  "privateAccessMode"?: "subscription" | "ppv" | "both";
  "ppvCostGems"?: number;
  "involvedSouls"?: string | ReadonlyArray<Record<string, unknown>>;
  "userId"?: string;
  "isDraft"?: boolean;
  "publishAt"?: string;
  "paidPreview"?: {
  "kind": "image";
} | {
  "kind": "video";
  "startMillis"?: number;
  "durationMillis": number;
};
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
}

export interface ProductMediaUploadRequest {
  "surface": "post" | "generation_reference" | "avatar" | "message" | "sponsor" | "complaint" | "account_deletion";
  "mediaType": "image" | "video" | "audio";
  "operation"?: "create" | "finalize" | "status";
  "imageId"?: string;
  "pendingId"?: string;
  "uploadId"?: string;
  "fileSizeBytes"?: number;
  "requireSignedPlayback"?: true;
}

export interface ProductGenerateRequest {
  "version": 2 | 3;
  "safetyClass"?: "sfw" | "nsfw";
  "outputOwner": {
  "entityId": string | null;
};
  "prompt": string;
  "controls": {
  "modality": "image";
  "quality": "low" | "regular" | "high";
  "durationSeconds": null;
} | {
  "modality": "video";
  "quality": "regular" | "high";
  "durationSeconds": 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 45 | 60;
} | {
  "modality": "video";
  "quality": "low";
  "durationSeconds": 5 | 10 | 15;
};
  "references": ReadonlyArray<{
  "id": string;
  "source": {
  "type": "post_image";
  "postId": string;
  "position": number;
  "assetId"?: string | null;
} | {
  "type": "post_video_frame";
  "postId": string;
  "position": number;
  "assetId": string;
  "frameTimeSeconds": number;
} | {
  "type": "uploaded_asset";
  "assetId": string;
  "pendingUploadId": string;
  "mediaType": "image" | "video";
} | {
  "type": "media_asset";
  "assetId": string;
};
}>;
  "upfrontPricingAuthorization"?: Record<string, unknown>;
  "expectedCommercialCommitment"?: Record<string, unknown>;
  "refinementActionId"?: string;
  "refinementPreparationId"?: string;
  "postMode"?: "publish" | "draft";
  "anatomyAssist"?: boolean;
  "retryParentRequestId"?: string;
  "referenceMediaPreflight"?: {
  "version": 1;
  "packageId": string;
  "bindingFingerprint": string;
};
  "retailConsentQuoteId"?: string;
  "pricingActionId"?: string;
  "ordinaryRetailConsent"?: {
  "version": 1;
  "termsFingerprint": string;
  "visibleGems": number;
  "bonusSpendPolicy": "real_only" | "bonus_first_then_bought";
};
}

export interface AccountConversationStartBody {
  "targetUserId": string;
  "recipientEntityId"?: string | null;
  "entityId"?: string | null;
}

export interface AccountConversationSendBody {
  "body"?: string;
  "media"?: ReadonlyArray<Record<string, unknown>>;
  "lockOffer"?: boolean;
  "offerCost"?: number | null;
  "recipientEntityId"?: string | null;
  "replyToMessageId"?: string;
  "nextMessageBilling"?: Record<string, unknown>;
  "billing"?: Record<string, unknown>;
}

export interface CreateAccountSoulRequest {
  "body": {
  "setupActionId": string;
  "actionId"?: string;
  "sourceDescription": string;
  "requestedIdentity": {
  "kind": "human" | "anime" | "creature" | "auto";
  "humanPresentation"?: "female" | "male" | null;
  "humanAnatomy"?: "vagina" | "penis";
  "creaturePresentation"?: "female" | "male" | "non-binary";
};
  "appearanceContractVersion"?: 2;
  "references"?: ReadonlyArray<{
  "imageAssetId": string;
}>;
  "pendingUploadId"?: string;
  "cloudflareImageId"?: string;
  "expectedCommercialCommitment": {
  "version": 1;
  "configuredValueCents": number;
  "chargeValueCents": number;
  "visibleGems": number;
  "bonusSpendPolicy": "bonus_first_then_bought";
  "newSoulAllowanceRevision"?: number;
};
  "purposeIds"?: ReadonlyArray<"talk" | "stories" | "learn" | "bond" | "self" | "pleasure">;
  "purpose"?: "talk" | "stories" | "learn" | "bond" | "self" | "pleasure";
  "purposeDetail"?: string | null;
};
  "query"?: Record<string, unknown>;
}

export interface GetAccountSoulRequest {
  "body"?: Record<string, unknown>;
  "query"?: {
  "entityId"?: string;
};
}

export interface ListAccountSoulDraftsRequest {
  "body"?: Record<string, unknown>;
  "query"?: Record<string, unknown>;
}

export interface GetAccountSoulDraftRequest {
  "body"?: Record<string, unknown>;
  "query"?: {
  "draftId"?: string;
  "inspiration"?: "1";
};
}

export interface GenerateAccountSoulLooksRequest {
  "body": {
  "draftId": string;
  "expectedRevision": number;
  "actionId"?: string;
  "sourceDescription": string;
  "requestedIdentity": {
  "kind": "human" | "anime" | "creature" | "auto";
  "humanPresentation"?: "female" | "male" | null;
  "humanAnatomy"?: "vagina" | "penis";
  "creaturePresentation"?: "female" | "male" | "non-binary";
};
  "appearanceContractVersion"?: 2;
  "references"?: ReadonlyArray<{
  "imageAssetId": string;
}>;
  "pendingUploadId"?: string;
  "cloudflareImageId"?: string;
  "expectedCommercialCommitment": {
  "version": 1;
  "configuredValueCents": number;
  "chargeValueCents": number;
  "visibleGems": number;
  "bonusSpendPolicy": "bonus_first_then_bought";
  "newSoulAllowanceRevision"?: number;
};
  "sourceDisposition"?: "preserve" | "remove" | "replace";
};
  "query"?: Record<string, unknown>;
}

export interface GenerateAccountSoulVoiceRequest {
  "body": {
  "draftId": string;
  "expectedRevision": number;
  "actionId"?: string;
  "prompt": string;
  "expectedCommercialCommitment": {
  "version": 1;
  "configuredValueCents": number;
  "chargeValueCents": number;
  "visibleGems": number;
  "bonusSpendPolicy": "bonus_first_then_bought";
  "newSoulAllowanceRevision"?: number;
};
};
  "query"?: Record<string, unknown>;
}

export interface SelectAccountSoulVoiceRequest {
  "body": {
  "draftId": string;
  "expectedRevision": number;
  "candidateId": string;
};
  "query"?: Record<string, unknown>;
}

export interface UpdateAccountSoulLanguagesRequest {
  "body": {
  "draftId": string;
  "expectedRevision": number;
  "expectedDetailsRevision": number;
  "spokenLanguages": ReadonlyArray<"english" | "chinese" | "spanish" | "french" | "german" | "italian" | "portuguese" | "russian" | "polish" | "arabic" | "turkish" | "persian" | "japanese" | "korean" | "hungarian" | "czech" | "danish" | "swedish" | "greek">;
};
  "query"?: Record<string, unknown>;
}

export interface PromoteAccountSoulRequest {
  "body": {
  "draftId": string;
  "expectedRevision": number;
  "expectedDetailsRevision": number;
  "displayName": string;
  "profileHandle": string;
  "publicHandlePolicyVersion": 3;
  "spokenLanguages": ReadonlyArray<"english" | "chinese" | "spanish" | "french" | "german" | "italian" | "portuguese" | "russian" | "polish" | "arabic" | "turkish" | "persian" | "japanese" | "korean" | "hungarian" | "czech" | "danish" | "swedish" | "greek">;
  "loreInput": string;
  "publishIntentId"?: string;
};
  "query"?: Record<string, unknown>;
}

export interface GetAccountSoulLoreRequest {
  "body"?: Record<string, unknown>;
  "query"?: {
  "entityId"?: string;
};
}

export interface UpdateAccountSoulLoreRequest {
  "body": {
  "entityId"?: string;
  "extension"?: string;
  "addition"?: string;
  "soulTagging"?: {
  "nsfwOnly"?: boolean;
};
};
  "query"?: Record<string, unknown>;
}

export interface CreateAccountSoulReferenceUploadRequest {
  "body"?: {
  "surface"?: "generation_reference";
  "mediaType"?: "image";
  "operation"?: "create";
};
  "query"?: Record<string, unknown>;
}

export interface FinalizeAccountSoulReferenceUploadRequest {
  "body": {
  "surface"?: "generation_reference";
  "mediaType"?: "image";
  "operation"?: "finalize";
  "imageId": string;
  "pendingId": string;
};
  "query"?: Record<string, unknown>;
}

export interface AbandonAccountSoulDraftRequest {
  "body": {
  "draftId": string;
  "expectedRevision": number;
};
  "query"?: Record<string, unknown>;
}

export interface DeleteAccountSoulDraftRequest {
  "body": {
  "draftId": string;
  "expectedRevision": number;
};
  "query"?: Record<string, unknown>;
}

export interface CheckAccountSoulHandleRequest {
  "body"?: Record<string, unknown>;
  "query": {
  "draftId": string;
  "publicHandlePolicyVersion": "3";
  "handle": string;
};
}

export interface StartAccountSoulConversationRequest {
  "body": {
  "targetUserId": string;
  "recipientEntityId"?: string | null;
  "entityId"?: string | null;
};
  "query"?: Record<string, unknown>;
}

export interface CreateAccountSoulResponseRequest {
  "body": {
  "body"?: string;
  "media"?: ReadonlyArray<{
  "type": "audio" | "image" | "video";
  "assetId"?: string;
  "muxAssetId"?: string | null;
  "muxPlaybackId"?: string | null;
  "cloudflareImageId"?: string | null;
  "imageUrl"?: string | null;
  "previewCloudflareImageId"?: string | null;
  "previewImageUrl"?: string | null;
  "duration"?: number | null;
}>;
  "lockOffer"?: boolean;
  "offerCost"?: number | null;
  "recipientEntityId"?: string | null;
  "targetEntityId"?: string | null;
  "entityId"?: string | null;
  "replyToMessageId"?: string | null;
  "reply_to_message_id"?: string | null;
  "nextMessageBilling"?: {
  "source": "not_applicable" | "subscription_free_message" | "creator_budget" | "bonus_gems" | "real_gems";
  "payer": "none" | "creator_budget" | "subscription_benefit" | "fan";
  "fanChargeState": "free" | "paid";
  "chargedVisibleGems": number;
  "visibleGemHalfUnits"?: number | null;
  "chargedValueCents": number;
  "resolvedAt": string;
  "expiresAt": string;
  "policyVersionId": string | null;
  "gemValueVersionId": string | null;
  "creatorBudgetId": string | null;
  "creatorBudgetVersion": number | null;
  "commercialTermsId"?: string | null;
  "commercialTermsVersion"?: number | null;
  "commercialTermsMode"?: "creator_funded" | "fan_paid" | null;
  "configuredFanPriceValueCents"?: number | null;
  "chargedFanPriceValueCents"?: number | null;
  "fanPriceHalfGemUnits"?: number | null;
  "effectiveMinValueCents"?: number | null;
  "effectiveMinHalfGemUnits"?: number | null;
  "maxValueCents"?: number | null;
  "maxHalfGemUnits"?: number | null;
  "operationCostValueCents"?: number | null;
  "operationCostPolicyVersionId"?: string | null;
  "priceBoundsPolicyVersionId"?: string | null;
  "centsPerGemSnapshot"?: number | null;
  "bonusEligible"?: boolean | null;
  "bonusAllowancePolicyVersionId"?: string | null;
  "dependencyFingerprint"?: string | null;
} | null;
  "billing"?: {
  "source": "not_applicable" | "subscription_free_message" | "creator_budget" | "bonus_gems" | "real_gems";
  "payer": "none" | "creator_budget" | "subscription_benefit" | "fan";
  "fanChargeState": "free" | "paid";
  "chargedVisibleGems": number;
  "visibleGemHalfUnits"?: number | null;
  "chargedValueCents": number;
  "resolvedAt": string;
  "expiresAt": string;
  "policyVersionId": string | null;
  "gemValueVersionId": string | null;
  "creatorBudgetId": string | null;
  "creatorBudgetVersion": number | null;
  "commercialTermsId"?: string | null;
  "commercialTermsVersion"?: number | null;
  "commercialTermsMode"?: "creator_funded" | "fan_paid" | null;
  "configuredFanPriceValueCents"?: number | null;
  "chargedFanPriceValueCents"?: number | null;
  "fanPriceHalfGemUnits"?: number | null;
  "effectiveMinValueCents"?: number | null;
  "effectiveMinHalfGemUnits"?: number | null;
  "maxValueCents"?: number | null;
  "maxHalfGemUnits"?: number | null;
  "operationCostValueCents"?: number | null;
  "operationCostPolicyVersionId"?: string | null;
  "priceBoundsPolicyVersionId"?: string | null;
  "centsPerGemSnapshot"?: number | null;
  "bonusEligible"?: boolean | null;
  "bonusAllowancePolicyVersionId"?: string | null;
  "dependencyFingerprint"?: string | null;
} | null;
  "mediaPreflightReceipt"?: {
  "version": 1;
  "stageId": string;
  "bindingFingerprint": string;
};
  "mediaPreflightDraftId"?: string;
  "mediaPreflightBodyRevision"?: number;
} | {
  "batchVersion": 1;
  "batchId": string;
  "actions": ReadonlyArray<{
  "ordinal": number;
  "actionId": string;
  "body": string;
  "replyToMessageId": string | null;
  "expectedBilling": {
  "source": "not_applicable" | "subscription_free_message" | "creator_budget" | "bonus_gems" | "real_gems";
  "payer": "none" | "creator_budget" | "subscription_benefit" | "fan";
  "fanChargeState": "free" | "paid";
  "chargedVisibleGems": number;
  "visibleGemHalfUnits"?: number | null;
  "chargedValueCents": number;
  "resolvedAt": string;
  "expiresAt": string;
  "policyVersionId": string | null;
  "gemValueVersionId": string | null;
  "creatorBudgetId": string | null;
  "creatorBudgetVersion": number | null;
  "commercialTermsId"?: string | null;
  "commercialTermsVersion"?: number | null;
  "commercialTermsMode"?: "creator_funded" | "fan_paid" | null;
  "configuredFanPriceValueCents"?: number | null;
  "chargedFanPriceValueCents"?: number | null;
  "fanPriceHalfGemUnits"?: number | null;
  "effectiveMinValueCents"?: number | null;
  "effectiveMinHalfGemUnits"?: number | null;
  "maxValueCents"?: number | null;
  "maxHalfGemUnits"?: number | null;
  "operationCostValueCents"?: number | null;
  "operationCostPolicyVersionId"?: string | null;
  "priceBoundsPolicyVersionId"?: string | null;
  "centsPerGemSnapshot"?: number | null;
  "bonusEligible"?: boolean | null;
  "bonusAllowancePolicyVersionId"?: string | null;
  "dependencyFingerprint"?: string | null;
} | null;
}>;
} | {
  "batchVersion": 1;
  "batchId": string;
  "reconcileActions": ReadonlyArray<{
  "ordinal": number;
  "actionId": string;
}>;
};
  "query": {
  "id": string;
  "messageId"?: string;
  "targetWindow"?: "unread-anchor";
  "cursor"?: string;
  "limit"?: string;
  "pricingOnly"?: "1" | "true" | "0" | "false";
  "entityId"?: string;
};
}

export interface GetAccountSoulResponsesRequest {
  "body"?: Record<string, unknown>;
  "query": {
  "id": string;
  "messageId"?: string;
  "targetWindow"?: "unread-anchor";
  "cursor"?: string;
  "limit"?: string;
  "pricingOnly"?: "1" | "true" | "0" | "false";
  "entityId"?: string;
};
}

export interface GetAccountOperationRequest {
  "body"?: Record<string, unknown>;
  "query": {
  "workflowId"?: string;
  "requestId"?: string;
  "generationId"?: string;
  "generationIds"?: string;
  "surface": string;
  "contextKey": string;
  "requesterType": "account" | "soul";
  "requesterEntityId"?: string;
  "targetSoulId"?: string;
};
}

export interface GetAccountCreatorPlanRequest {
  "body"?: Record<string, unknown>;
  "query"?: {
  "historyLimit"?: string;
};
}

export interface ProductGeneratePricingRequest {
  "version": 2 | 3;
  "safetyClass"?: "sfw" | "nsfw";
  "outputOwner": {
  "entityId": string | null;
};
  "prompt": string;
  "controls": {
  "modality": "image";
  "quality": "low" | "regular" | "high";
  "durationSeconds": null;
} | {
  "modality": "video";
  "quality": "regular" | "high";
  "durationSeconds": 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 45 | 60;
} | {
  "modality": "video";
  "quality": "low";
  "durationSeconds": 5 | 10 | 15;
};
  "references": ReadonlyArray<{
  "id": string;
  "source": {
  "type": "post_image";
  "postId": string;
  "position": number;
  "assetId"?: string | null;
} | {
  "type": "post_video_frame";
  "postId": string;
  "position": number;
  "assetId": string;
  "frameTimeSeconds": number;
} | {
  "type": "uploaded_asset";
  "assetId": string;
  "pendingUploadId": string;
  "mediaType": "image" | "video";
} | {
  "type": "media_asset";
  "assetId": string;
};
}>;
  "upfrontPricingAuthorization"?: Record<string, unknown>;
  "expectedCommercialCommitment"?: Record<string, unknown>;
  "refinementActionId"?: string;
  "refinementPreparationId"?: string;
  "pricingActionId"?: string;
  "postMode"?: "publish" | "draft";
  "anatomyAssist"?: boolean;
  "retryParentRequestId"?: string;
  "referenceMediaPreflight"?: {
  "version": 1;
  "packageId": string;
  "bindingFingerprint": string;
};
}

export type SponsorshipIndependenceCorrectionResolution = "not_required" | "pending" | "corrected" | "already_satisfied" | "refunded_before_correction" | "manual_conflict";

export interface CreatorPerformancePayload {
  "webSurface"?: CreatorMetricsWebSurface;
  "currentActiveSubscribers": number | null;
  "currentMonth": CreatorPerformanceRow;
  "history": ReadonlyArray<CreatorPerformanceRow>;
  "selectedMonthStart": string;
  "selectedMonth": CreatorPerformanceRow;
  "dailyHistory": ReadonlyArray<CreatorDailyPerformanceRow>;
  "gemSpendBreakdown": CreatorGemSpendBreakdown;
  "gemSpendEntries": ReadonlyArray<CreatorGemSpendEntry>;
  "gemSpendEntriesTotal": number;
  "gemSpendEntriesLimit": number;
  "gemSpendEntriesOffset": number;
  "gemSpendEntriesHasMore"?: boolean;
  "gemSpendEntriesNextCursor"?: string | null;
  "gemSpendCategoryFilter": CreatorGemSpendCategoryFilter;
  "subscriptionPurchases": ReadonlyArray<CreatorSubscriptionPurchaseEntry>;
  "subscriptionPurchasesLimit": number;
  "subscriptionPurchasesHasMore": boolean;
  "subscriptionPurchasesNextCursor": string | null;
  "topGemSpenders": ReadonlyArray<CreatorTopGemSpender>;
  "topPpvPosts": ReadonlyArray<CreatorTopPpvPostPerformance>;
  "topOffers": ReadonlyArray<CreatorTopOfferPerformance>;
  "activeSubscribers": ReadonlyArray<CreatorActiveSubscriber>;
  "activeSubscribersTotal": number | null;
  "activeSubscribersLimit": number;
  "activeSubscribersOffset": number;
  "activeSubscribersHasMore"?: boolean;
  "activeSubscribersNextCursor"?: string | null;
  "payoutPeriodSummary": CreatorPayoutPeriodSummary | null;
}

export interface CreatorPerformanceRow {
  "month_start": string;
  "month_end": string | null;
  "subscriptions_received": number;
  "current_active_subscribers": number | null;
  "fulfilled_gems_received": number;
  "fan_messages_received": number;
  "computed_at": string | null;
}

export interface CreatorDailyPerformanceRow {
  "day_date": string;
  "subscriptions_received": number;
  "current_active_subscribers": number | null;
  "fulfilled_gems_received": number;
  "fan_messages_received": number;
  "computed_at": string | null;
}

export interface CreatorGemSpendBreakdown {
  "tips": number;
  "messages": number;
  "offers": number;
  "other": number;
}

export interface CreatorGemSpendEntry {
  "id": string;
  "occurred_at": string;
  "spender_user_id": string | null;
  "spender_conversation_id": string | null;
  "spender_username": string | null;
  "purpose": string;
  "category": CreatorGemSpendCategory;
  "context_type": string | null;
  "context_label": string | null;
  "gems": number;
  "real_gem_half_units": number;
  "bonus_gem_half_units": number;
  "legacy_bonus_gem_half_units": number;
  "funding_basis": "wallet" | "legacy_performance_credit" | "legacy_unclassified";
  "status": string;
  "recovery": CreatorRecoveryPresentation;
  "earnings_eligibility": CreatorEarningsEligibilityPresentation;
}

export type CreatorGemSpendCategory = "tips" | "messages" | "offers" | "other";

export interface CreatorRecoveryPresentation {
  "affected": boolean;
  "amount_cents": number;
  "source_kind": "spend" | "subscription" | "sponsorship_policy_correction" | null;
  "reason_code": string | null;
}

export interface CreatorEarningsEligibilityPresentation {
  "eligible": boolean | null;
  "reason": string | null;
  "snapshot_id": string | null;
  "participation_policy"?: "requires_monetized_soul" | "independent_of_creator_plan" | null;
  "participation_policy_version"?: number | null;
  "correction_required"?: boolean;
  "correction_resolution"?: SponsorshipIndependenceCorrectionResolution | null;
}

export type CreatorGemSpendCategoryFilter = CreatorGemSpendCategory | "all";

export interface CreatorSubscriptionPurchaseEntry {
  "id": string;
  "occurred_at": string;
  "purchaser_user_id": string;
  "purchaser_conversation_id": string | null;
  "purchaser_username": string | null;
  "purchaser_display_name": string | null;
  "amount_cents": number;
  "currency": string;
  "provider": string | null;
  "recovery": CreatorRecoveryPresentation;
  "earnings_eligibility": CreatorEarningsEligibilityPresentation;
}

export interface CreatorTopGemSpender {
  "spender_user_id": string;
  "spender_conversation_id": string | null;
  "spender_username": string | null;
  "spender_display_name": string | null;
  "spender_image": string | null;
  "total_gems": number;
  "spend_count": number;
  "last_spend_at": string | null;
  "breakdown": CreatorGemSpendBreakdown;
}

export interface CreatorTopPpvPostPerformance {
  "post_id": string;
  "caption": string | null;
  "current_ppv_cost_gems": number;
  "total_gems": number;
  "purchase_count": number;
  "buyer_count": number;
  "last_purchased_at": string | null;
  "post_created_at": string | null;
}

export interface CreatorTopOfferPerformance {
  "offer_id": string;
  "description": string | null;
  "media_type": string | null;
  "source_cost_gems": number;
  "source_created_at": string | null;
  "preview_url": string | null;
  "cloudflare_image_id": string | null;
  "mux_playback_id": string | null;
  "total_gems": number;
  "purchase_count": number;
  "buyer_count": number;
  "reuse_purchase_count": number;
  "last_purchased_at": string | null;
}

export interface CreatorActiveSubscriber {
  "subscriber_user_id": string;
  "subscriber_conversation_id": string | null;
  "subscriber_username": string | null;
  "subscriber_display_name": string | null;
  "subscriber_image": string | null;
  "access_grant_type": "subscription" | "soul_subscription" | "free_until" | "admin_grant" | "promo";
  "access_until": string | null;
  "subscription_status": string | null;
  "subscribed_at": string | null;
}

export interface CreatorPayoutPeriodSummary {
  "creator_id": string;
  "period_start": string;
  "period_end": string;
  "currency": "USD";
  "totals": CreatorPayoutPeriodTotals;
}

export interface CreatorPayoutPeriodTotals {
  "performance_gems": number;
  "earnings_gems": number;
  "performance_value_cents": number;
  "earnings_value_cents": number;
  "bonus_value_cents": number;
  "platform_cost_cents": number;
  "gross_earnings_cents": number;
  "creator_profit_cents": number;
  "creator_net_profit_cents": number;
  "raw_creator_net_profit_cents": number;
  "recovery_liability_cents": number;
  "recovery_applied_cents": number;
  "outstanding_liability_cents": number;
  "effective_creator_net_profit_cents": number;
  "recovered": boolean;
  "reversed": boolean;
  "subscription_charge_cents": number;
  "subscription_transaction_fee_cents": number;
  "subscription_creator_net_profit_cents": number;
  "referral_bonus_cents": number;
  "remix_redemption_earnings_cents": number;
}

export interface CreatorPerformanceGraph {
  "entityId": string;
  "webSurface": CreatorMetricsWebSurface;
  "view": "analytics" | "earnings";
  "period": CreatorPerformanceGraphPeriod;
  "start": string;
  "end": string;
  "granularity": "hour" | "day";
  "earningsUnavailableReason": "canonical_period_earnings_unavailable" | null;
  "points": ReadonlyArray<CreatorPerformanceGraphPoint>;
}

export type CreatorPerformanceGraphPeriod = "day" | "week" | "month" | "year";

export interface CreatorPerformanceGraphPoint {
  "at": string;
  "subscriptions_received": number | null;
  "current_active_subscribers": number | null;
  "fulfilled_gems_received": number | null;
  "fan_messages_received": number | null;
  "creator_net_profit_cents": number | null;
  "referral_bonus_cents": number | null;
}

export interface accountSoulSettingsSchema {
  "schemaVersion": 1;
  "entityId": string;
  "surface": "nsfw-disabled" | "nsfw-enabled";
  "profile": {
  "handle": string;
  "displayName": string;
  "bio": string | null;
  "status": string;
  "webSurfaceVisibility": "com" | "red" | "both" | null;
  "identityBasicsLocked": boolean;
  "identityLocked": boolean;
  "identitySetupComplete": boolean;
  "remixSourceShareBasisPoints": number | null;
};
  "automation": {
  "enableAutomatedResponsesOffers": boolean;
  "enableAudioMessageGeneration": boolean;
  "enableVisualOfferGeneration": boolean;
  "enablePrivateAssetManagement": boolean;
  "enableSponsorshipRequests": boolean;
  "enableGemSpend": boolean;
  "enableAutoInteraction"?: boolean;
  "autoLikeReplies"?: "off" | "first_10" | "all";
  "autoFollowBack"?: "off" | "every_follower";
} | null;
  "nsfwCreationMode": "never" | "only_me" | "only_in_messages" | "always" | null;
  "likeness": {
  "consumerPolicy": "only_me" | "mutuals" | "everyone";
};
  "subscription": {
  "priceCents": number | null;
  "planPriceId": string | null;
  "discountAudience": "all" | "referred" | "none" | null;
  "discountVersion": number | null;
  "subscriberPostDiscountPercent": 0 | 10 | 25 | 50 | 80 | null;
};
  "offerPrices": {
  "image": {
  "valueCents": number;
  "visibleGems": number;
  "gemValueVersionId": string | null;
  "pricePolicyVersionId": string | null;
};
  "video": {
  "valueCents": number;
  "visibleGems": number;
  "gemValueVersionId": string | null;
  "pricePolicyVersionId": string | null;
};
} | null;
  "generationPriceBounds": {
  "image": {
  "minValueCents": number;
  "maxValueCents": number;
  "minVisibleGems": number;
  "maxVisibleGems": number;
  "policyVersionId": string | null;
  "source": "catalog" | "fallback";
};
  "video": {
  "minValueCents": number;
  "maxValueCents": number;
  "minVisibleGems": number;
  "maxVisibleGems": number;
  "policyVersionId": string | null;
  "source": "catalog" | "fallback";
};
};
  "messageTerms": {
  "mode": "creator_funded" | "fan_paid";
  "configuredFanPriceValueCents": number;
  "chargedFanPriceValueCents": number;
  "fanPriceHalfGemUnits": number;
  "version": number;
  "operationCostPolicyVersionId": string;
  "priceBoundsPolicyVersionId": string;
  "gemValueVersionId": string;
} | null;
  "fanMessageBudget": {
  "enabled": boolean;
  "allocatedValueCents": number;
  "availableValueCents": number;
  "consumedValueCents": number;
  "version": number;
} | null;
  "nativeProfileAvailable": boolean;
  "automationMutation": {
  "fields": ReadonlyArray<"enableAutomatedResponsesOffers" | "enableAudioMessageGeneration" | "enableVisualOfferGeneration" | "enablePrivateAssetManagement" | "enableSponsorshipRequests" | "enableAutoInteraction" | "autoLikeReplies" | "autoFollowBack">;
  "nativeCas": false;
  "durableReplayJournal": false;
};
  "nsfwNude": {
  "state": "empty" | "generating" | "ready" | "failed";
  "requestedMode": "never" | "only_me" | "only_in_messages" | "always" | null;
  "operationId": string | null;
  "operationStartedAt": string | null;
} | null;
}

export interface accountSoulAutomationInputSchema {
  "entityId": string;
  "enableAutomatedResponsesOffers"?: boolean;
  "enableAudioMessageGeneration"?: boolean;
  "enableVisualOfferGeneration"?: boolean;
  "enablePrivateAssetManagement"?: boolean;
  "enableSponsorshipRequests"?: boolean;
  "enableAutoInteraction"?: boolean;
  "autoLikeReplies"?: "off" | "first_10" | "all";
  "autoFollowBack"?: "off" | "every_follower";
}

export interface accountSoulAutomationReceiptSchema {
  "kind": "creator-automation-preferences";
  "schemaVersion": 1;
  "accountId": string;
  "entityId": string;
  "preferences": {
  "enableAutomatedResponsesOffers": boolean;
  "enableAudioMessageGeneration": boolean;
  "enableVisualOfferGeneration": boolean;
  "enablePrivateAssetManagement": boolean;
  "enableSponsorshipRequests": boolean;
  "enableGemSpend": boolean;
  "enableAutoInteraction"?: boolean;
  "autoLikeReplies"?: "off" | "first_10" | "all";
  "autoFollowBack"?: "off" | "every_follower";
};
}

export type CreatorMetricsWebSurface = "nsfw-disabled" | "nsfw-enabled";

export interface ListAccountConversationsRequest {
  "body"?: Record<string, unknown>;
  "query"?: {
  "id"?: string;
  "q"?: string;
  "cursor"?: string;
  "limit"?: string;
  "view"?: "all" | "recent" | "unread";
};
}

export interface GetAccountUnreadMessageCountRequest {
  "body"?: Record<string, unknown>;
  "query"?: Record<string, unknown>;
}

export interface MarkAccountConversationReadRequest {
  "body": {
  "conversationId": string;
  "readThroughMessageId": string;
  "reason"?: string;
};
  "query"?: Record<string, unknown>;
}

export interface GetAccountCreatorPerformanceRequest {
  "query": {
  "entityId": string;
  "month"?: string;
  "category"?: "all" | "tips" | "messages" | "offers" | "other";
  "limit"?: string;
  "gem_spend_cursor"?: string;
  "subscription_purchase_limit"?: string;
  "subscription_purchase_cursor"?: string;
  "subscriber_limit"?: string;
  "subscriber_cursor"?: string;
};
  "body"?: Record<string, unknown>;
}

export interface GetAccountCreatorPerformanceGraphRequest {
  "query": {
  "entityId": string;
  "period": "day" | "week" | "month" | "year";
  "start": string;
  "view"?: "analytics" | "earnings";
};
  "body"?: Record<string, unknown>;
}

export interface GetAccountSoulSettingsRequest {
  "query": {
  "entityId": string;
};
  "body"?: Record<string, unknown>;
}

export interface UpdateAccountSoulAutomationPreferencesRequest {
  "body": {
  "entityId": string;
  "enableAutomatedResponsesOffers"?: boolean;
  "enableAudioMessageGeneration"?: boolean;
  "enableVisualOfferGeneration"?: boolean;
  "enablePrivateAssetManagement"?: boolean;
  "enableSponsorshipRequests"?: boolean;
  "enableAutoInteraction"?: boolean;
  "autoLikeReplies"?: "off" | "first_10" | "all";
  "autoFollowBack"?: "off" | "every_follower";
};
  "query"?: Record<string, unknown>;
}

export interface MessageSendBillingPreview {
  "source": "not_applicable" | "subscription_free_message" | "creator_budget" | "bonus_gems" | "real_gems";
  "affordable": boolean;
  "chargedVisibleGems": number;
  "visibleGemHalfUnits"?: number | null;
  "chargedValueCents": number;
  "fanPayableValueCents"?: number | null;
  "fanPayableHalfGemUnits"?: number | null;
  "freeMessagesRemaining": number | null;
  "freeMessagesTotal"?: number | null;
  "bonusMessageUnitsRemaining": number | null;
  "availableBoughtValueCents": number;
  "availableBonusValueCents": number;
  "resolvedAt"?: string | null;
  "expiresAt"?: string | null;
  "payer"?: "none" | "creator_budget" | "subscription_benefit" | "fan" | null;
  "fanChargeState"?: "free" | "paid" | null;
  "policyVersionId"?: string | null;
  "gemValueVersionId"?: string | null;
  "creatorBudgetId"?: string | null;
  "creatorBudgetVersion"?: number | null;
  "commercialTermsId"?: string | null;
  "commercialTermsVersion"?: number | null;
  "commercialTermsMode"?: "creator_funded" | "fan_paid" | null;
  "configuredFanPriceValueCents"?: number | null;
  "chargedFanPriceValueCents"?: number | null;
  "fanPriceHalfGemUnits"?: number | null;
  "effectiveMinValueCents"?: number | null;
  "effectiveMinHalfGemUnits"?: number | null;
  "maxValueCents"?: number | null;
  "maxHalfGemUnits"?: number | null;
  "operationCostValueCents"?: number | null;
  "operationCostPolicyVersionId"?: string | null;
  "priceBoundsPolicyVersionId"?: string | null;
  "centsPerGemSnapshot"?: number | null;
  "bonusEligible"?: boolean | null;
  "bonusAllowancePolicyVersionId"?: string | null;
  "dependencyFingerprint"?: string | null;
}

export interface MessageSendBillingExpectedTerms {
  "source": "not_applicable" | "subscription_free_message" | "creator_budget" | "bonus_gems" | "real_gems";
  "payer": "none" | "creator_budget" | "subscription_benefit" | "fan";
  "fanChargeState": "free" | "paid";
  "chargedVisibleGems": number;
  "visibleGemHalfUnits"?: number | null;
  "chargedValueCents": number;
  "resolvedAt": string;
  "expiresAt": string;
  "policyVersionId": string | null;
  "gemValueVersionId": string | null;
  "creatorBudgetId": string | null;
  "creatorBudgetVersion": number | null;
  "commercialTermsId"?: string | null;
  "commercialTermsVersion"?: number | null;
  "commercialTermsMode"?: "creator_funded" | "fan_paid" | null;
  "configuredFanPriceValueCents"?: number | null;
  "chargedFanPriceValueCents"?: number | null;
  "fanPriceHalfGemUnits"?: number | null;
  "effectiveMinValueCents"?: number | null;
  "effectiveMinHalfGemUnits"?: number | null;
  "maxValueCents"?: number | null;
  "maxHalfGemUnits"?: number | null;
  "operationCostValueCents"?: number | null;
  "operationCostPolicyVersionId"?: string | null;
  "priceBoundsPolicyVersionId"?: string | null;
  "centsPerGemSnapshot"?: number | null;
  "bonusEligible"?: boolean | null;
  "bonusAllowancePolicyVersionId"?: string | null;
  "dependencyFingerprint"?: string | null;
}

export interface AccountMessagePricingOnlyResponse {
  "beforeSendDisclosureEnabled": boolean;
  "nextMessageBilling": MessageSendBillingPreview;
  "pricingPolicyVersionId": string | null;
}

export interface AccountSoulFundingQuote {
  "actionId": string;
  "quoteId": string;
  "entityId": string;
  "webSurface": "nsfw-disabled" | "nsfw-enabled";
  "messageCount": number;
  "configuredValueCents": number;
  "chargeValueCents": number;
  "visibleGems": number;
  "visibleGemHalfUnits": number;
  "termsVersion": number;
  "budgetVersion": number;
  "operationCostValueCents": number;
  "operationCostPolicyVersionId": string;
  "gemValueVersionId": string;
  "gemValueVersion": number;
  "centsPerGemSnapshot": number;
  "roundingPolicy": {
  "visible": "half_gem_ceil";
  "charge": "round_half_up" | "floor" | "ceil";
};
  "resolvedAt": string;
  "expiresAt": string;
  "dependencyFingerprint": string;
  "maxMessageCount": number;
}

export interface AccountSoulMessageBudgetSafe {
  "id": string;
  "entityId": string;
  "enabled": boolean;
  "allocatedValueCents": number;
  "availableValueCents": number;
  "consumedValueCents": number;
  "version": number;
  "gemValueVersionId": string | null;
  "centsPerGemSnapshot": number | null;
  "loadedRealBudgetCents": number;
  "loadedRealBudgetVisibleGems": number;
  "minVisibleGems": number;
  "maxVisibleGems": number;
  "quoteVersion": number;
  "policyVersion": number | null;
  "createdAt": string | null;
  "updatedAt": string | null;
}

export interface AccountSoulDiscountPolicy {
  "entityId": string;
  "version": number;
  "discountAudience": "all" | "referred" | "none";
  "status": "active" | "retired" | "draft";
  "effectiveFrom": string | null;
  "effectiveTo": string | null;
}

export interface AccountSoulDiscountPreview {
  "status": "available" | "disabled" | "unavailable";
  "audience": "all" | "referred" | "none";
  "baseAmountCents": number;
  "discountedAmountCents": number | null;
  "currency": string;
  "intervalDays": number;
  "reason": string | null;
}

export interface AccountSoulEconomicMutationAcknowledgment {
  "success": true;
  "entityId": string;
}

export interface AccountSoulEconomicMutationOutcomeUnknown {
  "error": "native_success_projection_unavailable";
  "outcome": "mutation_outcome_unknown";
  "reconciliationRequired": true;
  "automaticRetryAllowed": false;
}

export interface AccountSoulEconomicReadProjectionUnavailable {
  "error": "native_success_projection_unavailable";
  "outcome": "read_projection_unavailable";
  "reconciliationRequired": false;
  "automaticRetryAllowed": false;
}

export interface UpdateAccountSoulGenerationPricesInput {
  "entityId": string;
  "contentOfferImagePriceGems"?: number;
  "contentOfferVideoPriceGems"?: number;
}

export interface UpdateAccountSoulSubscriptionPriceInput {
  "entityId": string;
  "subscriptionPriceCents": number;
}

export interface GetAccountSoulDiscountAudienceInput {
  "entityId": string;
  "baseAmountCents"?: string;
  "subscriptionPlanPriceId"?: string;
}

export interface UpdateAccountSoulDiscountAudienceInput {
  "entityId": string;
  "discountAudience": "all" | "referred" | "none";
  "reason"?: string;
}

export interface UpdateAccountSoulMessageTermsInput {
  "entityId": string;
  "fanMessageCommercialTermsMode": "creator_funded" | "fan_paid";
  "fanMessagePriceHalfGemUnits"?: number | null;
  "fanMessageCommercialTermsExpectedVersion"?: number | null;
}

export interface SetAccountSoulMessageBudgetEnabledInput {
  "entityId": string;
  "enableFanMessageBudget": boolean;
  "fanMessageBudgetExpectedVersion"?: number | null;
}

export interface PrepareAccountSoulMessageBudgetInput {
  "entityId": string;
  "messageCount": number;
}

export interface CommitAccountSoulMessageBudgetInput {
  "entityId": string;
  "quote": AccountSoulFundingQuote;
}

export interface getAccountSoulLikenessPolicyInput {
  "entityId": string;
}

export interface updateAccountSoulLikenessPolicyInput {
  "entityId": string;
  "consumerPolicy": "only_me" | "mutuals" | "everyone";
}

export interface updateAccountSoulSurfaceVisibilityInput {
  "entityId": string;
  "webSurfaceVisibility": "com" | "red" | "both";
  "expectedWebSurfaceVisibility": "com" | "red" | "both";
}

export interface updateAccountSoulHandleInput {
  "entityId": string;
  "profileHandle": string;
  "expectedCurrentHandle": string | null;
  "publicHandlePolicyVersion": 3;
}

export interface updateAccountSoulDisplayNameInput {
  "entityId": string;
  "displayName": string | null;
}

export interface updateAccountSoulBioInput {
  "entityId": string;
  "bio": string | null;
}

export interface deleteAccountSoulInput {
  "entityId": string;
  "actionId": string;
}

export interface AccountSoulNonfinancialLikenessResponse {
  "policy": {
  "entityId": string;
  "consumerPolicy": "only_me" | "mutuals" | "everyone";
};
}

export interface AccountSoulNonfinancialProfileResponse {
  "entity": {
  "entityId": string;
  "handle": string;
  "displayName": string;
  "bio": string | null;
  "status": string;
  "webSurfaceVisibility": "com" | "red" | "both" | null;
};
}

export interface AccountSoulNonfinancialDisplayNameResponse {
  "entityId": string;
  "updated": true;
}

export interface AccountSoulNonfinancialBioResponse {
  "entityId": string;
  "bio": string | null;
}

export interface AccountSoulNonfinancialDeletionResponse {
  "deletion": {
  "requestId": string;
  "entityId": string;
  "state": "accepted" | "pending" | "completed" | "failed";
  "phase": string;
  "blockerCodes": ReadonlyArray<string>;
  "nextTransitionAt": string | null;
  "revision": number;
  "requestedAt": string;
  "finalizedAt": string | null;
};
  "statusLookup": {
  "operationId": "getAccountSoulDeletionStatus";
  "query": {
  "requestId": string;
  "entityId": string;
};
};
  "terminal": boolean;
}

export interface AccountSoulMutationOutcomeUnknown {
  "error": "native_success_projection_unavailable";
  "outcome": "mutation_outcome_unknown";
  "nativeStatus": number;
  "reconciliationRequired": true;
  "automaticRetryAllowed": false;
}

export interface AccountSoulDeletionStatusQuery {
  "entityId": string;
  "requestId": string;
}

export interface AccountSoulDeletionStatusResponse {
  "deletion": {
  "requestId": string;
  "entityId": string;
  "state": "accepted" | "pending" | "completed" | "failed";
  "phase": string;
  "blockerCodes": ReadonlyArray<string>;
  "nextTransitionAt": string | null;
  "revision": number;
  "requestedAt": string;
  "finalizedAt": string | null;
};
}

export interface UpdateAccountSoulGenerationPricesRequest {
  "body": UpdateAccountSoulGenerationPricesInput;
}

export interface UpdateAccountSoulSubscriptionPriceRequest {
  "body": UpdateAccountSoulSubscriptionPriceInput;
}

export interface GetAccountSoulDiscountAudienceRequest {
  "query": GetAccountSoulDiscountAudienceInput;
}

export interface UpdateAccountSoulDiscountAudienceRequest {
  "body": UpdateAccountSoulDiscountAudienceInput;
}

export interface UpdateAccountSoulMessageTermsRequest {
  "body": UpdateAccountSoulMessageTermsInput;
}

export interface SetAccountSoulMessageBudgetEnabledRequest {
  "body": SetAccountSoulMessageBudgetEnabledInput;
}

export interface PrepareAccountSoulMessageBudgetRequest {
  "body": PrepareAccountSoulMessageBudgetInput;
}

export interface CommitAccountSoulMessageBudgetRequest {
  "body": CommitAccountSoulMessageBudgetInput;
}

export interface GetAccountSoulLikenessPolicyRequest {
  "query": getAccountSoulLikenessPolicyInput;
}

export interface UpdateAccountSoulLikenessPolicyRequest {
  "body": updateAccountSoulLikenessPolicyInput;
}

export interface UpdateAccountSoulSurfaceVisibilityRequest {
  "body": updateAccountSoulSurfaceVisibilityInput;
}

export interface UpdateAccountSoulHandleRequest {
  "body": updateAccountSoulHandleInput;
}

export interface UpdateAccountSoulDisplayNameRequest {
  "body": updateAccountSoulDisplayNameInput;
}

export interface UpdateAccountSoulBioRequest {
  "body": updateAccountSoulBioInput;
}

export interface DeleteAccountSoulRequest {
  "body": deleteAccountSoulInput;
}

export interface GetAccountSoulDeletionStatusRequest {
  "query": AccountSoulDeletionStatusQuery;
}

export interface GetAccountPostRequest {
  "body"?: Record<string, unknown>;
  "query": {
  "id": string;
  "includeComments"?: "true" | "false";
};
}

export interface UpdateAccountPostRequest {
  "body": {
  "caption"?: string;
  "isPrivate"?: boolean;
  "privateAccessMode"?: "subscription" | "ppv" | "both";
  "ppvCostGems"?: number;
  "mediaOrder"?: ReadonlyArray<string>;
  "paidPreview"?: {
  "kind": "none";
} | {
  "kind": "image";
  "sourceAssetId": string;
} | {
  "kind": "video";
  "sourceAssetId": string;
  "startMillis"?: number;
  "durationMillis": number;
};
  "expectedAccessUpdatedAt"?: string;
  "isDraft"?: boolean;
  "expectedPreviewFingerprint"?: string;
  "publishedAttachmentActionId"?: string;
} | {
  "action": "return_to_draft";
  "actionId"?: string;
} | {
  "show_remix_parent": boolean;
} | {
  "remix_enabled": boolean;
};
  "query": {
  "id": string;
};
}

export interface DeleteAccountPostRequest {
  "body"?: {
  "action"?: "delete" | "schedule_when_sponsorship_ends";
};
  "query": {
  "id": string;
};
}

export interface GetAccountPostPublicationStatusRequest {
  "body"?: Record<string, unknown>;
  "query": {
  "id": string;
};
}

export interface PrepareAccountPostGenerationReferencesRequest {
  "body": {
  "version": 1;
  "references": ReadonlyArray<{
  "id": string;
  "captionLabel"?: string;
  "source": {
  "type": "post_image";
  "postId": string;
  "position": number;
  "assetId"?: string | null;
  "usage"?: "public_post_reference";
} | {
  "type": "post_video_frame";
  "postId": string;
  "position": number;
  "assetId": string;
  "usage"?: "public_post_reference";
  "frameTimeSeconds": number;
} | {
  "type": "post_video";
  "postId": string;
  "position": number;
  "assetId"?: string | null;
  "usage"?: "public_post_reference";
  "videoSelection": {
  "kind": "window";
  "startMillis": number;
  "endMillis": number;
};
} | {
  "type": "uploaded_asset";
  "assetId": string;
  "pendingUploadId": string;
  "mediaType": "image" | "video";
  "videoSelection"?: {
  "kind": "frame";
  "frameTimeSeconds": number;
} | {
  "kind": "window";
  "startMillis": number;
  "endMillis": number;
};
} | {
  "type": "media_asset";
  "assetId": string;
  "videoSelection"?: {
  "kind": "frame";
  "frameTimeSeconds": number;
} | {
  "kind": "window";
  "startMillis": number;
  "endMillis": number;
};
};
}>;
  "outputOwnerEntityId"?: string | null;
  "receipt"?: Record<string, unknown>;
  "mode"?: "read" | "prepare" | "retry_terminal_privacy";
  "retainedOriginalRequestId"?: string;
  "retryIntent"?: {
  "actionId": string;
  "retryFingerprint": string;
};
};
  "query"?: Record<string, unknown>;
}

export interface PrepareAccountMessageMediaRequest {
  "body": {
  "version": 1;
  "draftId": string;
  "bodyRevision": number;
  "body": string;
  "media": ReadonlyArray<{
  "type": "image" | "video";
  "assetId"?: string;
  "muxAssetId"?: string | null;
  "muxPlaybackId"?: string | null;
  "cloudflareImageId"?: string | null;
  "imageUrl"?: string | null;
  "previewCloudflareImageId"?: string | null;
  "previewImageUrl"?: string | null;
  "duration"?: number | null;
}>;
  "recipientEntityId"?: string | null;
  "receipt"?: {
  "version": 1;
  "stageId": string;
  "bindingFingerprint": string;
};
};
  "query": {
  "id": string;
};
}

export interface GetAccountMessageMediaPreparationRequest {
  "body": {
  "version": 1;
  "draftId": string;
  "bodyRevision": number;
  "body": string;
  "media": ReadonlyArray<{
  "type": "image" | "video";
  "assetId"?: string;
  "muxAssetId"?: string | null;
  "muxPlaybackId"?: string | null;
  "cloudflareImageId"?: string | null;
  "imageUrl"?: string | null;
  "previewCloudflareImageId"?: string | null;
  "previewImageUrl"?: string | null;
  "duration"?: number | null;
}>;
  "recipientEntityId"?: string | null;
  "receipt"?: {
  "version": 1;
  "stageId": string;
  "bindingFingerprint": string;
};
};
  "query": {
  "id": string;
};
}

export interface PrepareAccountMessageOfferRequest {
  "body": {
  "offerId": string;
  "expectedQuote": {
  "version": 1;
  "variant": {
  "id": string;
  "variantVersionId": string;
  "variantId": string;
  "version": number;
  "selector": {
  "productContext": "message_offer";
  "modality": "image" | "video";
  "safetyClass": "sfw" | "nsfw";
  "quality": "low" | "regular" | "high";
  "webSurface"?: "nsfw-disabled" | "nsfw-enabled";
};
  "rates": {
  "outputImageCents": number;
  "outputVideoSecondCents": number;
  "referenceImageCents": number;
  "referenceVideoSecondCents": number;
  "referenceAudioSecondCents": number;
};
  "admissionState": "available" | "unavailable";
  "roundingPolicy": "nearest_natural_min_one" | "floor" | "ceil";
  "bonusSpendPolicy": "real_only" | "bonus_first_then_bought";
  "metadata": Record<string, unknown>;
};
  "variantId": string;
  "variantVersionId": string;
  "variantVersion": number;
  "selector": {
  "productContext": "message_offer";
  "modality": "image" | "video";
  "safetyClass": "sfw" | "nsfw";
  "quality": "low" | "regular" | "high";
  "webSurface"?: "nsfw-disabled" | "nsfw-enabled";
};
  "usage": {
  "version": 1;
  "outputImageCount": number;
  "outputVideoSeconds": number;
  "referenceImagePresentations": number;
  "referenceVideoSeconds": number;
  "referenceAudioSeconds": number;
};
  "rates": {
  "outputImageCents": number;
  "outputVideoSecondCents": number;
  "referenceImageCents": number;
  "referenceVideoSecondCents": number;
  "referenceAudioSecondCents": number;
};
  "components": {
  "outputImage": {
  "key": "outputImage";
  "quantity": number;
  "rateCents": number;
  "unitRateCents": number;
  "valueCents": number;
};
  "outputVideo": {
  "key": "outputVideo";
  "quantity": number;
  "rateCents": number;
  "unitRateCents": number;
  "valueCents": number;
};
  "referenceImage": {
  "key": "referenceImage";
  "quantity": number;
  "rateCents": number;
  "unitRateCents": number;
  "valueCents": number;
};
  "referenceVideo": {
  "key": "referenceVideo";
  "quantity": number;
  "rateCents": number;
  "unitRateCents": number;
  "valueCents": number;
};
  "referenceAudio": {
  "key": "referenceAudio";
  "quantity": number;
  "rateCents": number;
  "unitRateCents": number;
  "valueCents": number;
};
};
  "catalogValueCents": number;
  "configuredValueCents": number;
  "pricingInputFingerprint": string;
  "postCatalogComponents": ReadonlyArray<{
  "key": string;
  "valueCents": number;
}>;
  "postCatalogValueCents": number;
  "dependencyVersions": {
  "generationPricingEpoch": number;
  "generationDiscountAllocatorVersion"?: "2";
};
  "creatorPlanDiscount": {
  "allocatorVersion"?: 2;
  "accountId": string;
  "benefitPeriodId": string | null;
  "benefitVersionId": string;
  "programRevision": number;
  "discountBasisPoints": number;
  "subsidyWholeGems": number;
  "remainderBefore": number;
  "remainderAfter": number;
  "remainderRevision": number;
} | null;
  "undiscountedVisibleGems": number;
  "undiscountedChargeValueCents": number;
  "visibleGems": number;
  "chargeValueCents": number;
  "gemValueVersionId": string;
  "gemValueVersion": number;
  "centsPerGemSnapshot": number;
  "roundingPolicy": {
  "visible": "nearest_natural_min_one" | "floor" | "ceil";
  "charge": "round_half_up" | "floor" | "ceil";
};
  "bonusSpendPolicy": "real_only" | "bonus_first_then_bought";
};
  "selection": {
  "quality": "Low" | "Regular" | "High";
  "durationSeconds"?: number;
};
};
  "query"?: Record<string, unknown>;
}

export interface AcceptAccountMessageOfferRequest {
  "body": {
  "offerId": string;
  "expectedCostGems"?: number;
  "expectedQuote"?: {
  "version": 1;
  "variant": {
  "id": string;
  "variantVersionId": string;
  "variantId": string;
  "version": number;
  "selector": {
  "productContext": "message_offer";
  "modality": "image" | "video";
  "safetyClass": "sfw" | "nsfw";
  "quality": "low" | "regular" | "high";
  "webSurface"?: "nsfw-disabled" | "nsfw-enabled";
};
  "rates": {
  "outputImageCents": number;
  "outputVideoSecondCents": number;
  "referenceImageCents": number;
  "referenceVideoSecondCents": number;
  "referenceAudioSecondCents": number;
};
  "admissionState": "available" | "unavailable";
  "roundingPolicy": "nearest_natural_min_one" | "floor" | "ceil";
  "bonusSpendPolicy": "real_only" | "bonus_first_then_bought";
  "metadata": Record<string, unknown>;
};
  "variantId": string;
  "variantVersionId": string;
  "variantVersion": number;
  "selector": {
  "productContext": "message_offer";
  "modality": "image" | "video";
  "safetyClass": "sfw" | "nsfw";
  "quality": "low" | "regular" | "high";
  "webSurface"?: "nsfw-disabled" | "nsfw-enabled";
};
  "usage": {
  "version": 1;
  "outputImageCount": number;
  "outputVideoSeconds": number;
  "referenceImagePresentations": number;
  "referenceVideoSeconds": number;
  "referenceAudioSeconds": number;
};
  "rates": {
  "outputImageCents": number;
  "outputVideoSecondCents": number;
  "referenceImageCents": number;
  "referenceVideoSecondCents": number;
  "referenceAudioSecondCents": number;
};
  "components": {
  "outputImage": {
  "key": "outputImage";
  "quantity": number;
  "rateCents": number;
  "unitRateCents": number;
  "valueCents": number;
};
  "outputVideo": {
  "key": "outputVideo";
  "quantity": number;
  "rateCents": number;
  "unitRateCents": number;
  "valueCents": number;
};
  "referenceImage": {
  "key": "referenceImage";
  "quantity": number;
  "rateCents": number;
  "unitRateCents": number;
  "valueCents": number;
};
  "referenceVideo": {
  "key": "referenceVideo";
  "quantity": number;
  "rateCents": number;
  "unitRateCents": number;
  "valueCents": number;
};
  "referenceAudio": {
  "key": "referenceAudio";
  "quantity": number;
  "rateCents": number;
  "unitRateCents": number;
  "valueCents": number;
};
};
  "catalogValueCents": number;
  "configuredValueCents": number;
  "pricingInputFingerprint": string;
  "postCatalogComponents": ReadonlyArray<{
  "key": string;
  "valueCents": number;
}>;
  "postCatalogValueCents": number;
  "dependencyVersions": {
  "generationPricingEpoch": number;
  "generationDiscountAllocatorVersion"?: "2";
};
  "creatorPlanDiscount": {
  "allocatorVersion"?: 2;
  "accountId": string;
  "benefitPeriodId": string | null;
  "benefitVersionId": string;
  "programRevision": number;
  "discountBasisPoints": number;
  "subsidyWholeGems": number;
  "remainderBefore": number;
  "remainderAfter": number;
  "remainderRevision": number;
} | null;
  "undiscountedVisibleGems": number;
  "undiscountedChargeValueCents": number;
  "visibleGems": number;
  "chargeValueCents": number;
  "gemValueVersionId": string;
  "gemValueVersion": number;
  "centsPerGemSnapshot": number;
  "roundingPolicy": {
  "visible": "nearest_natural_min_one" | "floor" | "ceil";
  "charge": "round_half_up" | "floor" | "ceil";
};
  "bonusSpendPolicy": "real_only" | "bonus_first_then_bought";
} | {
  "visibleGems": number;
  "configuredValueCents": number;
  "chargeValueCents": number;
  "gemValueVersionId": string;
  "centsPerGemSnapshot": number;
  "visibleRoundingPolicy": string;
  "chargeRoundingPolicy": string;
  "dependencyVersions": Record<string, unknown>;
  "quoteFingerprint": string;
};
  "selection"?: {
  "quality": "Low" | "Regular" | "High";
  "durationSeconds"?: number;
};
  "refinementPreparationId"?: string;
};
  "query"?: Record<string, unknown>;
}

export interface ListAccountDmRequestsRequest {
  "body"?: Record<string, unknown>;
  "query"?: {
  "entityId"?: string;
  "limit"?: string;
  "offset"?: string;
};
}

export interface PromoteAccountDmRequestRequest {
  "body": {
  "destination": "draft" | "public";
};
  "query": {
  "offerId": string;
};
}

export interface GetAccountPostUploadReceiptRequest {
  "body": {
  "caption": string;
  "mediaType": "image" | "video" | "mixed";
  "entityId": string | null;
  "mediaAttachments"?: ReadonlyArray<{
  "sourcePostId": string;
  "sourceAssetId"?: string;
  "mediaFitMode"?: "pad" | "crop";
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
} | {
  "mediaType": "image";
  "cloudflareImageId"?: string;
  "imageUrl"?: string;
  "pendingUploadId": string;
  "rawDimensions"?: Record<string, unknown>;
  "matteAnalysis"?: Record<string, unknown>;
  "mediaFitMode"?: "pad" | "crop";
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
} | {
  "mediaType": "video";
  "muxUploadId": string;
  "muxAssetId"?: string;
  "muxPlaybackId"?: string;
  "duration"?: number | null;
  "rawDimensions"?: Record<string, unknown>;
  "matteAnalysis"?: Record<string, unknown>;
  "mediaFitMode"?: "pad" | "crop";
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
}>;
  "imageAttachments"?: ReadonlyArray<{
  "mediaType"?: "image";
  "cloudflareImageId"?: string;
  "imageUrl"?: string;
  "pendingUploadId": string;
  "rawDimensions"?: Record<string, unknown>;
  "matteAnalysis"?: Record<string, unknown>;
  "mediaFitMode"?: "pad" | "crop";
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
}>;
  "mediaFitMode"?: "pad" | "crop";
  "muxUploadId"?: string;
  "muxAssetId"?: string;
  "muxPlaybackId"?: string;
  "duration"?: number | null;
  "rawDimensions"?: Record<string, unknown>;
  "matteAnalysis"?: Record<string, unknown>;
  "cloudflareImageId"?: string;
  "imageUrl"?: string;
  "pendingUploadId"?: string;
  "isPrivate"?: boolean;
  "privateAccessMode"?: "subscription" | "ppv" | "both";
  "ppvCostGems"?: number;
  "involvedSouls"?: string | ReadonlyArray<Record<string, unknown>>;
  "userId"?: string;
  "isDraft"?: boolean;
  "publishAt"?: string;
  "paidPreview"?: {
  "kind": "image";
} | {
  "kind": "video";
  "startMillis"?: number;
  "durationMillis": number;
};
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
};
  "query": {
  "uploadReceipt": "1";
};
}

export interface EditAccountPublishedPostAttachmentsRequest {
  "body"?: {
  "actionId"?: string;
  "selection"?: {
  "expectedAccessUpdatedAt": string;
  "items": ReadonlyArray<{
  "kind": "retained";
  "assetId": string;
} | {
  "kind": "draft" | "public-post";
  "sourcePostId": string;
  "sourceAssetId": string;
} | {
  "kind": "upload";
  "mediaType": "image";
  "pendingUploadId": string;
  "mediaFitMode"?: "pad" | "crop";
} | {
  "kind": "upload";
  "mediaType": "video";
  "muxUploadId": string;
  "mediaFitMode"?: "pad" | "crop";
}>;
};
};
  "query": {
  "id": string;
};
}

export interface ListAccountDraftPostsRequest {
  "body": {
  "scope": {
  "kind": "account_profile" | "all_souls";
} | {
  "kind": "soul";
  "soulId": string;
};
  "cursor"?: string | null;
  "limit"?: number;
};
  "query"?: Record<string, unknown>;
}

export interface GetAccountDraftPostRequest {
  "body"?: Record<string, unknown>;
  "query": {
  "postId": string;
  "scope"?: string;
  "postNowActionId"?: string;
};
}

export interface UpdateAccountDraftPostRequest {
  "body": {
  "action": "edit_media";
  "draftMedia": {
  "expectedAccessUpdatedAt": string;
  "items": ReadonlyArray<{
  "kind": "retained";
  "assetId": string;
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
} | {
  "kind": "draft" | "public-post";
  "sourcePostId": string;
  "sourceAssetId": string;
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
} | {
  "kind": "upload";
  "mediaType": "image";
  "pendingUploadId": string;
  "mediaFitMode"?: "pad" | "crop";
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
} | {
  "kind": "upload";
  "mediaType": "video";
  "muxUploadId": string;
  "mediaFitMode"?: "pad" | "crop";
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
}>;
};
  "caption"?: string;
  "postingAsEntityId"?: string | null;
  "publication"?: {
  "isPrivate": boolean;
  "privateAccessMode": "subscription" | "ppv" | "both";
  "ppvCostGems": number;
  "paidPreview"?: {
  "kind": "none";
} | {
  "kind": "image";
  "sourceAssetId": string;
} | {
  "kind": "video";
  "sourceAssetId": string;
  "startMillis"?: number;
  "durationMillis": number;
};
  "stagedPreview"?: {
  "kind": "image";
} | {
  "kind": "video";
  "startMillis"?: number;
  "durationMillis": number;
};
  "priorPreviewSource"?: string;
};
} | {
  "action": "edit_caption";
  "caption": string;
  "postingAsEntityId"?: string | null;
  "mediaOrder"?: ReadonlyArray<string>;
  "expectedAccessUpdatedAt"?: string;
} | {
  "action": "post";
  "caption": string;
  "isPrivate": boolean;
  "privateAccessMode"?: "subscription" | "ppv" | "both";
  "ppvCostGems": number;
  "postingAsEntityId"?: string | null;
  "mediaOrder"?: ReadonlyArray<string>;
  "paidPreview"?: {
  "kind": "none";
} | {
  "kind": "image";
  "sourceAssetId": string;
} | {
  "kind": "video";
  "sourceAssetId": string;
  "startMillis"?: number;
  "durationMillis": number;
};
  "expectedAccessUpdatedAt"?: string;
};
  "query": {
  "postId": string;
};
}

export interface DeleteAccountDraftPostRequest {
  "body"?: {
  "action"?: "delete" | "schedule_when_sponsorship_ends";
};
  "query": {
  "postId": string;
};
}

export interface GetAccountDraftPostAttachmentReceiptRequest {
  "body": {
  "action": "edit_media";
  "draftMedia": {
  "expectedAccessUpdatedAt": string;
  "items": ReadonlyArray<{
  "kind": "retained";
  "assetId": string;
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
} | {
  "kind": "draft" | "public-post";
  "sourcePostId": string;
  "sourceAssetId": string;
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
} | {
  "kind": "upload";
  "mediaType": "image";
  "pendingUploadId": string;
  "mediaFitMode"?: "pad" | "crop";
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
} | {
  "kind": "upload";
  "mediaType": "video";
  "muxUploadId": string;
  "mediaFitMode"?: "pad" | "crop";
  "transform"?: {
  "kind": "trim";
  "startSeconds": number;
  "endSeconds": number;
} | {
  "kind": "video-segments";
  "segments": ReadonlyArray<{
  "startSeconds": number;
  "endSeconds": number;
  "source"?: {
  "postId": string;
  "assetId": string;
};
}>;
} | {
  "kind": "crop";
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
}>;
};
  "caption"?: string;
  "postingAsEntityId"?: string | null;
  "publication"?: {
  "isPrivate": boolean;
  "privateAccessMode": "subscription" | "ppv" | "both";
  "ppvCostGems": number;
  "paidPreview"?: {
  "kind": "none";
} | {
  "kind": "image";
  "sourceAssetId": string;
} | {
  "kind": "video";
  "sourceAssetId": string;
  "startMillis"?: number;
  "durationMillis": number;
};
  "stagedPreview"?: {
  "kind": "image";
} | {
  "kind": "video";
  "startMillis"?: number;
  "durationMillis": number;
};
  "priorPreviewSource"?: string;
};
};
  "query": {
  "postId": string;
  "attachmentEditReceipt": "1";
};
}

export interface ScheduleAccountDraftPostRequest {
  "body": {
  "action": "schedule" | "reschedule" | "cancel";
  "expectedRevision": number;
  "publishAt"?: string;
  "caption"?: string;
  "postingAsEntityId"?: string | null;
  "isPrivate"?: boolean;
  "privateAccessMode"?: "subscription" | "ppv" | "both";
  "ppvCostGems"?: number;
  "mediaOrder"?: ReadonlyArray<string>;
  "paidPreview"?: {
  "kind": "none";
} | {
  "kind": "image";
  "sourceAssetId": string;
} | {
  "kind": "video";
  "sourceAssetId": string;
  "startMillis"?: number;
  "durationMillis": number;
};
  "expectedAccessUpdatedAt"?: string;
};
  "query": {
  "postId": string;
};
}

export interface ListAccountPostAssemblyCandidatesRequest {
  "body"?: Record<string, unknown>;
  "query"?: {
  "postedAsEntityId"?: string;
  "query"?: string;
  "cursor"?: string;
  "mediaType"?: "image" | "video";
  "paidBundle"?: "1";
  "videoAttachmentTargetId"?: string;
};
}

export interface ListAccountPostAttachmentCandidatesRequest {
  "body"?: Record<string, unknown>;
  "query": {
  "postedAsEntityId": string;
  "query"?: string;
  "cursor"?: string;
  "targetId": string;
  "sourceKind"?: "draft" | "public-post";
};
}

export interface ListAccountDraftPostCandidatesRequest {
  "body"?: Record<string, unknown>;
  "query"?: {
  "postedAsEntityId"?: string;
  "query"?: string;
  "cursor"?: string;
  "mediaType"?: "video";
  "excludePostIds"?: string;
};
}

export interface CreateAccountVideoCompositionRequest {
  "body": {
  "segments": ReadonlyArray<{
  "sourcePostId": string;
  "sourceAssetId"?: string;
  "startSeconds": number;
  "endSeconds": number;
}>;
  "caption"?: string;
  "entityId"?: string | null;
};
  "query"?: Record<string, unknown>;
}

export interface GetAccountVideoCompositionRequest {
  "body"?: Record<string, unknown>;
  "query": {
  "operationId": string;
};
}

export interface CreateAccountPostArtworkCropRequest {
  "body": {
  "actionId"?: string;
  "postId": string;
  "assetId": string;
  "sourcePosition": number;
  "destinationId"?: string;
  "purpose": "avatar" | "challenge-banner" | "challenge-thumbnail" | "series-banner" | "series-thumbnail" | "line-banner";
  "frame": {
  "x": number;
  "y": number;
  "width": number;
  "height": number;
};
};
  "query"?: Record<string, unknown>;
}

export interface GetAccountCreatorUploadConsentRequest {
  "body"?: Record<string, unknown>;
  "query"?: Record<string, unknown>;
}

export interface AcceptAccountCreatorUploadConsentRequest {
  "body": {
  "accepted": true;
  "policyVersion": string;
  "creatorEntityId"?: string | null;
};
  "query"?: Record<string, unknown>;
}

export interface ResolveAccountPostReferenceRequest {
  "body": {
  "url": string;
  "outputOwner"?: {
  "entityId"?: string | null;
};
};
  "query"?: Record<string, unknown>;
}

export interface ListAccountSeriesRequest {
  "query"?: {
  "scope"?: "explore" | "liked" | "your";
  "limit"?: string;
  "cursor"?: string;
  "query"?: string;
  "sort"?: "latest" | "hottest";
  "presentation"?: "discovery";
};
}

export interface GetAccountSeriesRequest {
  "query": {
  "seriesId": string;
  "presentation"?: "header";
};
}

export interface CreateAccountSeriesRequest {
  "body": {
  "title": string;
  "description": string;
  "hashtag": string;
  "expectedRevision"?: number;
  "tagIds"?: ReadonlyArray<string>;
  "webSurfaceVisibility"?: "com" | "red" | "both" | "none";
};
}

export interface UpdateAccountSeriesRequest {
  "query": {
  "seriesId": string;
};
  "body": {
  "title": string;
  "description": string;
  "hashtag": string;
  "expectedRevision": number;
  "tagIds"?: ReadonlyArray<string>;
  "webSurfaceVisibility"?: "com" | "red" | "both" | "none";
};
}

export interface DeleteAccountSeriesRequest {
  "query": {
  "seriesId": string;
};
  "body": {
  "expectedRevision": number;
};
}

export interface ListAccountSeriesPostsRequest {
  "query": {
  "seriesId": string;
  "limit"?: string;
  "cursor"?: string;
  "sort"?: "hottest" | "newest" | "oldest";
};
}

export interface ListAccountSeriesFanCreationsRequest {
  "query": {
  "seriesId": string;
  "limit"?: string;
  "cursor"?: string;
  "canonEligibility"?: "true";
};
}

export interface GetAccountSeriesCanonRequest {
  "query": {
  "seriesId": string;
  "mode"?: "sequence" | "placement" | "drawer";
  "seasonId"?: string;
  "startPostId"?: string;
  "initialSeasonId"?: string;
  "cursor"?: string;
  "limit"?: string;
};
}

export interface PromoteAccountSeriesFanCreationRequest {
  "query": {
  "seriesId": string;
};
  "body": {
  "intent"?: "add-episode";
  "postId": string;
  "seasonId": string;
  "episodeNumber": number;
  "expectedSeriesRevision": number;
  "expectedSeasonRevision": number;
  "moveConfirmation"?: string;
};
}

export interface UpdateAccountSeriesArtworkRequest {
  "query": {
  "seriesId": string;
};
  "body": {
  "coverAssetId"?: string | null;
  "thumbnailAssetId"?: string | null;
  "expectedRevision": number;
};
}

export interface SetAccountSeriesPinRequest {
  "query": {
  "seriesId": string;
};
  "body": {
  "pinned": boolean;
};
}

export interface ListAccountLinesRequest {
  "query"?: {
  "ownerUserId"?: string;
  "profileEntityId"?: string;
  "entityId"?: string;
  "seriesId"?: string;
  "sort"?: "newest" | "oldest";
  "direction"?: "ascending" | "descending";
  "presentation"?: "cards" | "seasons";
  "limit"?: string;
  "cursor"?: string;
};
}

export interface GetAccountLineRequest {
  "query": {
  "id": string;
};
}

export interface CreateAccountLineRequest {
  "body": {
  "parentType"?: "profile" | "series";
  "seriesId"?: string | null;
  "entityId"?: string | null;
  "profileEntityId"?: string | null;
  "name": string;
  "description"?: string;
  "hashtag": string;
  "postIds": ReadonlyArray<string>;
  "movePostIds"?: ReadonlyArray<string>;
  "bannerAssetId"?: string | null;
  "expectedRevision"?: number;
};
}

export interface UpdateAccountLineRequest {
  "query": {
  "id": string;
};
  "body": {
  "parentType"?: "profile" | "series";
  "seriesId"?: string | null;
  "entityId"?: string | null;
  "profileEntityId"?: string | null;
  "name": string;
  "description"?: string;
  "hashtag": string;
  "postIds": ReadonlyArray<string>;
  "movePostIds"?: ReadonlyArray<string>;
  "bannerAssetId"?: string | null;
  "expectedRevision": number;
};
}

export interface DeleteAccountLineRequest {
  "query": {
  "id": string;
};
  "body": {
  "expectedRevision": number;
};
}

export interface MoveAccountLineRequest {
  "body": {
  "profileEntityId": string | null;
  "seriesId": string | null;
  "lineId": string;
  "anchorLineId": string;
  "placement": "before" | "after";
  "expectedRevision": string | null;
};
}

export interface ListAccountLineCandidatesRequest {
  "query"?: {
  "profileEntityId"?: string;
  "entityId"?: string;
  "seriesId"?: string;
  "limit"?: string;
  "cursor"?: string;
  "query"?: string;
  "selectedOnly"?: "true";
  "fanCreationsOnly"?: "true";
  "postedAsEntityId"?: string;
  "includeFanCreations"?: "true" | "false";
  "selectedPostIds"?: string;
};
}

export interface ListAccountChallengesRequest {
  "query": {
  "state": "open" | "closed";
  "limit"?: string;
  "cursor"?: string;
};
}

export interface GetAccountChallengeRequest {
  "query": {
  "challengeId": string;
  "creationFundingLimit"?: "1";
};
}

export interface GetAccountChallengeCreationOptionsRequest {
  "query": {
  "ownerTimezone": string;
  "creationFundingLimit"?: "1";
};
}

export interface ListAccountChallengeSourceCandidatesRequest {
  "query"?: {
  "query"?: string;
  "limit"?: string;
  "cursor"?: string;
  "postedAsEntityId"?: string;
};
}

export interface CreateAccountChallengeRequest {
  "body": {
  "discoveryTagIds"?: ReadonlyArray<string>;
  "webSurfaceVisibility"?: "origin" | "none";
  "bannerMediaAssetId"?: string | null;
  "thumbnailMediaAssetId"?: string | null;
  "name": string;
  "hashtag": string;
  "description": string;
  "ownerTimezone": string;
  "fundedCreationsPerAccount": number;
  "maxCreationFundingGems"?: number | null;
  "maxCreationFundingLimit"?: {
  "visibleGemHalfUnits": number;
  "gemValueVersionId": string;
} | null;
  "everyRemixQualifies"?: boolean;
  "sources": ReadonlyArray<{
  "postId": string;
}>;
  "creationBudgetGems": number;
  "expirationDate": string;
  "rewardCapabilities": {
  "like": {
  "enabled": boolean;
  "term": {
  "displayedGems": number;
  "threshold": number;
};
  "budgetGems": number;
};
  "prize": {
  "enabled": true;
  "placementCount"?: number;
  "places": ReadonlyArray<{
  "place": number;
  "displayedGems": number;
  "creatorPrize"?: string | null;
}>;
};
};
  "generationPreference"?: {
  "instruction": string;
  "productAssetId": string | null;
  "referenceAdmissionId"?: string | null;
};
  "rulesAcceptance": {
  "affirmative": true;
  "rulesRevision": number;
  "policyRevision": string;
  "rulesHref": string;
};
};
}

export interface UpdateAccountChallengeRequest {
  "query": {
  "challengeId": string;
};
  "body": {
  "operation": "save_configuration";
  "expectedRevision": string;
  "patch": {
  "everyRemixQualifies"?: boolean;
  "maxCreationFundingGems"?: number | null;
  "maxCreationFundingLimit"?: {
  "visibleGemHalfUnits": number;
  "gemValueVersionId": string;
} | null;
  "metadata"?: {
  "discoveryTagIds"?: ReadonlyArray<string>;
  "webSurfaceVisibility"?: "origin" | "none";
  "bannerMediaAssetId"?: string | null;
  "thumbnailMediaAssetId"?: string | null;
  "name"?: string;
  "hashtag"?: string;
  "description"?: string;
  "fundedCreationsPerAccount"?: number;
  "ownerTimezone"?: string | null;
  "expirationDate"?: string | null;
};
  "sources"?: ReadonlyArray<{
  "postId": string;
}>;
  "preference"?: {
  "instruction": string;
  "productAssetId": string | null;
  "referenceAdmissionId"?: string | null;
};
  "rewardCapabilities"?: {
  "like"?: {
  "enabled": boolean;
  "term": {
  "displayedGems"?: number;
  "amountAuthored"?: boolean;
  "threshold": number;
};
};
  "prize"?: {
  "enabled": true;
  "placementCount"?: number;
  "places": ReadonlyArray<{
  "place": number;
  "displayedGems": number;
  "creatorPrize"?: string | null;
  "amountAuthored"?: true;
}>;
  "expirationDate": string | null;
};
};
};
};
}

export interface ManageAccountChallengeLifecycleRequest {
  "query": {
  "challengeId": string;
};
  "body": {
  "operation": "close";
  "expectedRevision": string;
  "reason"?: "owner_closed";
} | {
  "operation": "exclude";
  "expectedRevision": string;
  "scope": "creation";
  "targetCreationId": string;
  "expectedCreationEligibilityRevision": string;
  "reasonCode": "owner_removed_creation";
  "reason": string;
} | {
  "operation": "exclude";
  "expectedRevision": string;
  "scope": "account";
  "targetAccountId": string;
  "expectedParticipantStateRevision": string;
  "reasonCode": "owner_blocked_account";
  "reason": string;
};
}

export interface QuoteAccountChallengeFundingRequest {
  "query": {
  "challengeId": string;
};
  "body": {
  "expectedRevision": string;
  "poolKind": "creation" | "reward";
  "operation": "load" | "withdraw";
  "displayedGems": number;
} | {
  "expectedRevision": string;
  "poolKind": "creation" | "reward";
  "operation": "withdraw";
  "withdrawAll": true;
} | {
  "expectedRevision": string;
  "poolKind": "prize_place";
  "operation": "increase";
  "placeUpdates": ReadonlyArray<{
  "place": number;
  "newDisplayedGems": number;
  "amountAuthored"?: true;
}>;
};
}

export interface FundAccountChallengeRequest {
  "query": {
  "challengeId": string;
};
  "body": {
  "operation": "load_creation" | "load_like_reward";
  "expectedRevision": string;
  "displayedGems": number;
  "quoteId": string;
  "quoteFingerprint": string;
} | {
  "operation": "withdraw_creation" | "withdraw_like_reward";
  "expectedRevision": string;
  "displayedGems": number;
  "quoteId": string;
  "quoteFingerprint": string;
} | {
  "operation": "increase_prize_places";
  "expectedRevision": string;
  "placeUpdates": ReadonlyArray<{
  "place": number;
  "newDisplayedGems": 0;
  "newValueCents": 0;
  "gemValueVersionId": null;
  "centsPerGemSnapshot": null;
  "deltaDisplayedGems": 0;
  "deltaValueCents": 0;
  "quoteId": null;
  "quoteFingerprint": null;
} | {
  "place": number;
  "newDisplayedGems": number;
  "newValueCents": number;
  "gemValueVersionId": string;
  "centsPerGemSnapshot": number;
  "deltaDisplayedGems": number;
  "deltaValueCents": number;
  "quoteId": string;
  "quoteFingerprint": string;
} | {
  "place": number;
  "newDisplayedGems": number;
  "newValueCents": number;
  "gemValueVersionId": string;
  "centsPerGemSnapshot": number;
  "deltaDisplayedGems": 0;
  "deltaValueCents": 0;
  "quoteId": null;
  "quoteFingerprint": null;
}>;
};
}

export interface UpdateAccountChallengeCoverRequest {
  "query": {
  "challengeId": string;
};
  "body": {
  "coverAssetId": string | null;
  "expectedRevision": number;
};
}

export interface SetAccountChallengePinRequest {
  "query": {
  "challengeId": string;
};
  "body": {
  "pinned": boolean;
};
}

export interface ListAccountChallengeOwnerSourceCandidatesRequest {
  "query": {
  "challengeId": string;
  "query"?: string;
  "limit"?: string;
  "cursor"?: string;
  "postedAsEntityId"?: string;
};
}

export interface GetAccountChallengeRewardWithdrawalRequest {
  "query": {
  "challengeId": string;
  "actionId": string;
  "boundaryId"?: string;
};
}

export interface GetAccountSoulGenerationQuoteRequest {
  "body"?: Record<string, unknown>;
  "query"?: {
  "draftId"?: string;
};
}

export interface GetAccountSoulActionRequest {
  "body"?: Record<string, unknown>;
  "query": {
  "actionId": string;
  "action": "looks_initial" | "looks_regeneration" | "voice";
  "draftId"?: string;
};
}

export interface UpdateAccountSoulDraftPurposeRequest {
  "body": {
  "draftId": string;
  "expectedRevision": number;
  "expectedDetailsRevision": number;
  "purposeIds": ReadonlyArray<"talk" | "stories" | "learn" | "bond" | "self" | "pleasure">;
  "purposeDetail"?: string | null;
};
  "query"?: Record<string, unknown>;
}

export interface UpdateAccountSoulPurposeRequest {
  "body": {
  "entityId": string;
  "expectedPurposeRevision": number;
  "purposeIds": ReadonlyArray<"talk" | "stories" | "learn" | "bond" | "self" | "pleasure">;
  "purposeDetail"?: string | null;
};
  "query"?: Record<string, unknown>;
}

export interface ResolveAccountSoulPublicationWelcomeRequest {
  "body": {
  "entityId": string;
};
  "query"?: Record<string, unknown>;
}

export interface UpdateAccountSoulSpokenLanguagesRequest {
  "body": {
  "entityId": string;
  "spokenLanguages": ReadonlyArray<"english" | "chinese" | "spanish" | "french" | "german" | "italian" | "portuguese" | "russian" | "polish" | "arabic" | "turkish" | "persian" | "japanese" | "korean" | "hungarian" | "czech" | "danish" | "swedish" | "greek">;
};
  "query"?: Record<string, unknown>;
}

export interface CreateAccountSoulAvatarUploadRequest {
  "body"?: {
  "surface"?: "avatar";
  "mediaType"?: "image";
  "operation"?: "create";
};
  "query"?: Record<string, unknown>;
}

export interface FinalizeAccountSoulAvatarUploadRequest {
  "body": {
  "surface"?: "avatar";
  "mediaType"?: "image";
  "operation"?: "finalize";
  "imageId": string;
  "pendingId": string;
};
  "query"?: Record<string, unknown>;
}

export interface UpdateAccountSoulAvatarRequest {
  "body": {
  "entityId": string;
  "imageUrl": string;
  "pendingUploadId": string;
  "assetId": string;
};
  "query"?: Record<string, unknown>;
}

export interface GetAccountSoulAvatarAdmissionRequest {
  "body"?: Record<string, unknown>;
  "query": {
  "entityId": string;
  "packageId": string;
};
}

export interface GetAccountSoulLookPreviewRequest {
  "body"?: Record<string, unknown>;
  "query": {
  "draftId": string;
  "assetId": string;
  "epoch"?: string;
  "variant"?: "blurred";
  "mode"?: "legacy_composite_compat_v1";
};
}

export interface UpdateAccountSoulSubscriberPostDiscountRequest {
  "body": {
  "entityId": string;
  "subscriberPostDiscountPercent": 0 | 10 | 25 | 50 | 80;
};
  "query"?: Record<string, unknown>;
}

export interface UpdateAccountSoulNsfwCreationModeRequest {
  "body": {
  "entityId": string;
  "nsfwCreationMode": "never" | "only_me" | "only_in_messages" | "always";
};
  "query"?: Record<string, unknown>;
}

export interface AccountSoulMessageBudgetFundingFailure {
  "error": string;
  "code"?: string;
  "reason"?: string;
  "requiresReconfirmation"?: boolean;
  "requiredGems"?: number | null;
  "bonusSpendPolicy"?: "real_only" | "bonus_first_then_bought";
  "nextFundingQuote"?: AccountSoulFundingQuote | null;
}

export interface AccountMessageMediaPendingStage {
  "mediaSafetyState": "pending";
  "code": "message_media_preflight_pending";
  "bodyRevision": number;
  "conversationId": string;
  "phase": "body_pending" | "clearance_pending" | "interpretation_pending" | "interpretation_processing";
  "continuationKey"?: string;
  "receipt": {
  "version": 1;
  "stageId": string;
  "bindingFingerprint": string;
};
}

export interface AccountMessageMediaFailedStage {
  "mediaSafetyState": "failed";
  "code": "message_media_preflight_interpretation_failed" | "message_media_preflight_interpretation_invalid" | "message_media_preflight_interpretation_refused";
  "bodyRevision": number;
  "conversationId": string;
  "receipt": {
  "version": 1;
  "stageId": string;
  "bindingFingerprint": string;
};
}

export type AccountMessageMediaStageConflict = AccountMessageMediaPendingStage | AccountMessageMediaFailedStage | {
  "mediaSafetyState": "error";
  "code": string;
  "conversationId"?: string;
} | {
  "error": string;
  "code"?: string;
};

export interface GetAccountPostAttachmentImageRequest {
  "body"?: Record<string, unknown>;
  "query": {
  "id": string;
  "position": string;
  "asset": string;
};
}

export interface GetAccountGemWalletRequest {
  "body"?: Record<string, unknown>;
  "query"?: Record<string, unknown>;
}

export interface GetAccountGemWalletResponse {
  "walletSurface": "nsfw-disabled" | "nsfw-enabled";
  "balance": number;
  "realGems": number;
  "bonusGems": number;
  "spendFrozen": boolean;
}

export interface GetAccountSoulAppearanceRequest {
  "query": {
  "entityId": string;
};
  "body"?: Record<string, unknown>;
}

export interface GetAccountSoulAppearanceResponse {
  "entityId": string;
  "appearance": {
  "kind"?: string;
  "age"?: string;
  "gender"?: string;
  "humanAnatomy"?: string;
  "ethnicity"?: string;
  "eyeColor"?: string;
  "hairColor"?: string;
  "nose"?: string;
  "eyebrows"?: string;
  "lips"?: string;
  "jawline"?: string;
  "bodyDefinition"?: string;
  "bustSize"?: string;
  "waistSize"?: string;
  "bodyTone"?: string;
  "height"?: string;
  "handSize"?: string;
  "humanShaped"?: string;
  "creatureGender"?: string;
  "creatureDescription"?: string;
  "isAnimal"?: boolean;
  "legacyAnimeStyle"?: boolean;
} | null;
}

export interface GetAccountGenerationCapabilitiesRequest {
  "body"?: Record<string, unknown>;
  "query"?: Record<string, unknown>;
}

export interface GetAccountGenerationCapabilitiesResponse {
  "webSurface": "nsfw-disabled" | "nsfw-enabled";
  "imageQualities": ReadonlyArray<"low" | "regular" | "high">;
  "video": ReadonlyArray<{
  "quality": "low" | "regular" | "high";
  "identityMode": "generic" | "identity";
  "durationsSeconds": ReadonlyArray<number>;
}>;
}
