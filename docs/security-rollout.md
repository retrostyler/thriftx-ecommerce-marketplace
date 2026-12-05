# Security hardening rollout (review before merging/deploying)

## Changes

- Firebase ID tokens are verified server-side; order reads require ownership. Administrative access requires trusted Firebase custom claims (role admin or superadmin), not email addresses or client-writable role values.
- Buyer and seller-pending profile creation is unprivileged. Seller approval and carrier pickup details are managed by an administrator. User profile, order and payment records are private.
- Firestore and Storage rules default-deny unrecognized paths; sellers cannot publish products or edit financial/payment fields.
- Checkout computes authoritative prices from Firestore, persists payment intents, verifies the Razorpay HMAC and independently fetches captured payment details. A separate Razorpay webhook validates the signature over the raw payload and uses the same idempotent finalizer for browser-disconnect recovery. Order and inventory updates use a transaction, and duplicate verification cannot repeat fulfillment.
- Shiprocket tracking webhook requires the configured x-api-key token and records duplicate/stale events. Order-based APIs verify participants; raw carrier-ID mutation endpoints and the unused anonymous seller registration endpoint are retired.
- Image uploads authenticate sellers, use the authenticated UID, constrain image sizes and decode/re-encode the image.
- Per-account rate limits protect checkout creation, payment verification, shipping quotes and image processing; TTL cleanup must be configured for api_rate_limits.expiresAt.

## Required configuration and migration

1. Audit existing user roles, orders, stock, payment records, shipment records and storage access. Previous rules allowed unsafe writes; current data cannot automatically be assumed trustworthy. Inspect historical access, logs and suspicious transactions. Rotate any exposed credentials and revoke compromised sessions. Consult your payment provider if suspicious captures exist.
2. In an isolated Firebase project, assign verified administrators custom claims using the trusted Admin SDK (setCustomUserClaims, preserving other legitimate claims). Remove stale privileged claims; verify role and disable status for sellers. Never assign claims based on email strings or client data. Refresh tokens after claims change. Do not blindly migrate roles from the old users collection.
3. Set server-only variables from .env.example. FIREBASE_STORAGE_BUCKET is the target development/production bucket name; do not reuse production data for tests. Configure the exact matching token in Shiprocket's webhook settings (x-api-key). Do not expose the token in client env.
4. Set Razorpay test keys first; verify test capture mode. Configure a separate RAZORPAY_WEBHOOK_SECRET and subscribe the endpoint /api/razorpay/webhook to payment.captured. Confirm that all totals include the existing fee, tax policy and shipping policy before live use. No live payments are required to run CI.
5. Configure Firestore TTL for api_rate_limits.expiresAt. Review storage download tokens, public listing image access, and private avatar URLs. Existing download tokens may bypass later read-rule changes and may need rotation.
6. Deploy application and rules in a coordinated maintenance window after staging passes. These changes deliberately reject old unsigned/unauthenticated client calls. No production deployment is part of this PR.

## Deliberate safety restrictions

- Checkout with coupons and mixed-seller carts is blocked rather than trusting client discounts or sharing one order across multiple sellers. Re-enable only after server-side coupon eligibility/redemption and split-order authorization are implemented. The old coupon application endpoint was not present.
- Seller applications now remain pending; an administrator must approve and provision pickup information. Anonymous carrier account creation is disabled.
- Legacy raw-ID carrier endpoints return 410. Validate the primary shipment flow and any external callers before deployment.
- Buyers retrieve cached invoice/tracking details; shipment generation remains seller/admin-controlled.
- A captured payment with insufficient stock is recorded for refund review. Automatic refunds are not implemented. Reconcile any captured-but-unverified intents, failed gateway webhook deliveries and fulfillment_pending/manual_review orders from the provider dashboard; do not blindly retry charges or external shipment creation.
- Existing product images are intentionally public. Avatar object access is owner/admin only (download tokens need separate review).

## Dependency resolution

The unused root firebase-functions dependency was removed because its peer range conflicts with Firebase Admin 13. The separate functions/ project remains unchanged. CI must confirm the updated lockfile installs without peer-dependency bypasses.

## Verification gates

Run in a staging environment:

- npm ci; node --test tests/security/core.test.mjs; npm test -- --ci --runInBand; npm run build; npm audit --omit=dev --audit-level=high.
- Run the Firebase Rules emulator tests using the commands in .github/workflows/security-ci.yml.
- Confirm buyer registration, phone/Google signup, seller approval, product publication, authorized image upload, denied access by an unrelated account, successful test checkout, forged/incorrect/authorized-only payment rejection, duplicate callback, refund-review path, label and tracking access, webhook duplicates and out-of-order status, disabled legacy endpoints.
- Check provider dashboard against Firestore payment intents and verified payment records. Check existing order indexes and correct pickup/fulfillment configuration.
- Validate public store queries with rules (queries must constrain visibility), seller/admin dashboards and logout/session expiration. Verify actual Firebase App Hosting permissions and build environment.

A green CI run is not a penetration test or proof of production security. Keep this PR unmerged until review, migration and sandbox integration tests are complete.
