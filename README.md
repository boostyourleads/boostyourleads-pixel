# BoostYourLeads Official Pixel — Google Tag Manager Template

The official Google Tag Manager (GTM) custom tag template (v2.2) for the **BoostYourLeads First-Party Pixel**. Implement privacy-first web attribution, multi-channel click-ID capture, SPA route tracking, and conversion event reporting natively in GTM without custom HTML injection.

---

## Features

- **Zero-PII Architecture**: Captures structural form metadata (`form_start`, `form_submit`) without ever reading, transmitting, or hashing user input values. Automatically strips PII-like query parameters and custom event keys.
- **Native GTM Consent Mode v2**: Declares `access_consent` for `analytics_storage` and `ad_storage`, reacts live to consent updates via `addConsentListener`, and supports `requireExplicitConsent` mode for GDPR/EEA compliance.
- **Multi-Brand Installation & Write Key Security**: Supports canonical `byl_inst_*` Installation IDs and `byl_wk_*` Write Keys alongside legacy Workspace Client IDs.
- **Automated Pageview, SPA & Scroll Tracking**: Tracks initial page views, Single Page Application (`pushState` / `popstate`) navigations, and 25% / 50% / 75% / 100% scroll milestones.
- **Multi-Channel & Cross-Subdomain Attribution**: Preserves UTMs and ad/affiliate click IDs across all major platforms (`gclid`, `gbraid`, `wbraid`, `dclid`, `srsltid`, `msclkid`, `fbclid`, `fbc`, `fbp`, `ttclid`, `sccid`, `epik`, `rdt_cid`, `li_fat_id`, `twclid`, `sp_cid`, `tblci`, `irclickid`) plus a rolling 25-touch multi-source history (`byl.getClickIds()`, `byl.getAttribution()`) shared automatically across subdomains (`www.` → `quote.` → `checkout.`) with automatic self-referral exclusion and GA4 `dataLayer` fallback (`transaction_id`, `quote_id`, opaque `user_id`).
- **Canonical Conversion Events**: Send `purchase`, `lead_created`, `form_success`, `meeting_booked`, `add_to_cart`, or `checkout_started` with optional `value`, `currency`, `transactionId`, and non-PII custom parameters.
- **Permission-Centric Sandbox**: Built with Google Tag Manager's sandboxed APIs (`injectScript`, `copyFromWindow`, `callInWindow`, `isConsentGranted`, `addConsentListener`).

---

## Installation

You can import `template.tpl` directly into any Web GTM container:

1. Download `template.tpl` from your BoostYourLeads Pixel & Tracking setup page (or this repository).
2. In Google Tag Manager, navigate to **Templates → Tag Templates → New → ⋮ (Menu) → Import**.
3. Select `template.tpl` and click **Save**.

---

## Configuration

### 1. Base Initialization Tag (Required)

Create a new tag using **BoostYourLeads Official Pixel**:

1. **Tag Mode**: Select **Initialize BYL Pixel & Auto-Tracking**.
2. **Installation ID (Required)**: Enter your `byl_inst_...` Installation ID (or legacy Workspace ID) from BoostYourLeads.
3. **Installation Write Key (Recommended)**: Enter your `byl_wk_...` Write Key (required for canonical `byl_inst_*` installations).
4. **Environment**: Select `Production` or `Staging`.
5. **Auto-Tracking Options**: Toggle Page Views & SPA Navigation, Zero-PII Form Metadata, Scroll Depth, and Explicit Consent Mode as needed.
6. **Triggering**: Fire on **Initialization - All Pages** (or **Consent Initialization - All Pages** / **All Pages**).

### 2. Conversion Event Tags (Optional)

Create additional tags using **BoostYourLeads Official Pixel**:

1. **Tag Mode**: Select **Track Canonical Event (Conversion / Engagement)**.
2. **Event Type**: e.g. `purchase`, `lead_created`, `meeting_booked`, `checkout_started`.
3. **Conversion Value / Currency / Transaction ID (Optional)**: Bind GTM variables (e.g. `{{Order Total}}`, `CAD`, `{{Order ID}}`).
4. **Additional Event Parameters (Zero-PII)**: Attach non-PII metadata such as `planTier` or `ctaLabel`.
5. **Triggering**: Fire on your conversion trigger (e.g., Thank You page, Checkout completion, or custom Data Layer event).

---

## License

This project is licensed under the Apache License 2.0 — see the [LICENSE](LICENSE) file for details.
