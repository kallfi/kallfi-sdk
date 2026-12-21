import type { ProductGeneratePricingRequest, GetAccountGemWalletResponse, GetAccountSoulAppearanceRequest } from "../dist/generated.js";

const arbitrarySeconds: ProductGeneratePricingRequest["controls"] = {
  modality: "video", quality: "regular", durationSeconds: 6,
};
const low: ProductGeneratePricingRequest["controls"] = {
  modality: "video", quality: "low", durationSeconds: 15,
};
// @ts-expect-error Low retains its exact duration menu.
const invalidLow: ProductGeneratePricingRequest["controls"] = {
  modality: "video", quality: "low", durationSeconds: 6,
};
// @ts-expect-error The wallet belongs to one exact authenticated surface.
const invalidSurface: GetAccountGemWalletResponse["walletSurface"] = "global";
// @ts-expect-error The appearance read requires an exact Soul entity query.
const missingSoul: GetAccountSoulAppearanceRequest = {};
void arbitrarySeconds; void low; void invalidLow; void invalidSurface; void missingSoul;
