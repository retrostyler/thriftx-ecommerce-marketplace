# ThriftX — Circular Fashion Marketplace

A two-sided commerce product designed to help buyers discover pre-owned fashion and sellers manage their inventory, orders and fulfillment from a single platform.

**Next.js · React · Firebase · Razorpay · Shiprocket**

[Portfolio & case studies](https://arhamaqeel.vercel.app/)

## Product problem

Selling pre-owned fashion requires more than a storefront: buyers need to discover relevant listings and trust the purchase process, while sellers need simple tools for listing, pricing, inventory and fulfillment. The marketplace also needs an operational layer for reviewing products and managing transactions.

ThriftX explores these requirements through three connected experiences rather than an isolated shopping interface.

## Product experience

| Persona | Workflows represented in the codebase |
| --- | --- |
| Buyer | Browse and search, product details, wishlist, cart, checkout, order tracking and profile |
| Seller | Onboarding, dashboard, listing creation and editing, order management and analytics |
| Marketplace operator | Product approvals, vendor management, coupons, orders and reporting |

## System architecture

```mermaid
flowchart TD
    A[Buyer storefront] --> D[Next.js App Router]
    B[Seller dashboard] --> D
    C[Admin console] --> D
    D --> E[Firebase Authentication]
    D --> F[Cloud Firestore]
    D --> G[Firebase Storage]
    D --> H[Next.js API routes]
    H --> I[Firebase Admin SDK]
    H --> J[Razorpay integration]
    H --> K[Shiprocket integration]
    K -. Shipment events .-> H
```

### Engineering decisions

| Area | Approach |
| --- | --- |
| Application structure | Next.js App Router organizes the storefront, role-specific interfaces and API endpoints |
| Identity and persistence | Firebase Authentication, Firestore and Storage support account, catalog and order workflows |
| State management | React and Zustand support client-side interactions |
| Commerce operations | Server-side integration routes for payment, shipping and order processing |
| Catalog governance | Product approval and visibility workflows in the admin console |
| UI and quality | Tailwind CSS, Radix UI, Jest and Testing Library |

The current repository includes payment-order and verification routes, shipping-rate and shipment-management routes, tracking and webhook handlers. Integration presence does not imply that live payments, fulfillment, or production authorization have been independently validated.

## Product measurement

The following metrics define how the marketplace could be evaluated:

| Area | Proposed KPI |
| --- | --- |
| Acquisition | New buyer and seller registrations |
| Activation | First listing published or first purchase completed |
| Marketplace health | Listing approval time, sell-through rate and active sellers |
| Commerce | Checkout conversion, completed order value and gross merchandise value (GMV) |
| Operations | Cancellation rate, fulfillment turnaround and delivery success |
| Retention | Repeat purchases and repeat seller activity |

These are proposed measurement definitions, not measured results from the repository. Historical business metrics should be published separately with their time window, source and permission to share.

## Technology stack

- **Web:** Next.js 15, React 19, Tailwind CSS 4, Radix UI, Lucide.
- **Data and identity:** Firebase client SDK, Firebase Admin SDK, Firestore, Firebase Authentication and Storage.
- **Commerce integrations:** Razorpay and Shiprocket.
- **Client state and forms:** Zustand and React Hook Form.
- **Testing:** Jest and Testing Library.

## Local development

Prerequisites: Node.js 20+ (use a compatible supported LTS release), npm and an isolated Firebase development project.

```bash
git clone https://github.com/retrostyler/thriftx-ecommerce-marketplace.git
cd thriftx-ecommerce-marketplace
npm ci
npm run dev
```

Open http://localhost:3000. Configure the Firebase client settings in `src/firebase/config.js` for your own development project; review authentication providers, Firestore and Storage configuration before enabling data access. Do not connect a local test deployment to a production customer database.

For server-side integrations, configure the following variables in an untracked local environment file or your deployment provider's secret manager:

| Environment variable | Purpose |
| --- | --- |
| FIREBASE_PROJECT_ID | Server Firebase project |
| FIREBASE_CLIENT_EMAIL | Service account identity |
| FIREBASE_PRIVATE_KEY | Server-only service account key |
| RAZORPAY_KEY_ID | Payment provider key identifier |
| RAZORPAY_KEY_SECRET | Server-only payment provider secret |
| SHIPROCKET_EMAIL | Shipping integration account |
| SHIPROCKET_PASSWORD | Shipping integration secret |

Use sandbox/test credentials where supported. Never commit secret values or use production credentials for experimentation.

### Validation commands

```bash
npm test
npm run test:coverage
npm run build
```

These scripts are defined in `package.json`. Passing results have not been independently established for this documentation revision.

## Repository map

```text
src/app/                  Storefront and Next.js routes
src/app/seller/           Seller workspace
src/app/admin/            Marketplace operations
src/app/api/              Integration endpoints
src/firebase/             Client Firebase initialization
src/lib/firebaseAdmin.js  Server Firebase initialization
src/lib/shipping/         Shiprocket integration helpers
firestore.rules           Firestore authorization configuration
storage.rules             Storage authorization configuration
firebase.json             Firebase project deployment configuration
```

## Deployment and project status

The project configuration references Firebase App Hosting. Validate the build, environment configuration and security rules in an isolated environment before deploying. Do not deploy rules or enable live payment/shipping integrations without an authorization and integration review.

**Status:** portfolio engineering project. A production-readiness audit, including access-control and payment/webhook validation, remains necessary.

## Next engineering milestones

- Role-based authorization and security-rule regression tests.
- Verified payment and shipping integration flows with sandbox credentials.
- Reliable order-state transitions and integration failure handling.
- Product analytics instrumentation and funnel measurement.
- Accessibility and performance evaluation on representative devices.

[Explore more product and engineering work](https://arhamaqeel.vercel.app/)
