![Hackathon Logo](docs/images/hackathon.png?raw=true "Hackathon Logo")

# Sitecore Hackathon 2026

## Team name

XM Boys

## Category

Best Marketplace App for Sitecore AI - Build something publishable. Not just a demo.

## Description

**Keystone** is an AI-powered content governance extension for Sitecore XM Cloud that analyzes page metadata in real time and provides actionable recommendations across five categories:

-   **SEO Health** — Validates meta titles, descriptions, keywords, and Open Graph fields against best practices. It uses OpenAI to detect issues like keyword stuffing, missing fields, and suboptimal length.
-   **Brand Voice** — Leverages Sitecore's Brand Review API to score page content against your organization's brand kit, surfacing tone-of-voice misalignments, guideline violations, and field-level recommendations.
-   **Accessibility** — Checks for missing OG images, missing titles, and other metadata-level accessibility gaps.
-   **Readability** — Evaluates title/description quality with rule-based checks plus OpenAI-powered suggestions for clarity and engagement.
-   **Performance** — Flags suboptimal OG image formats and other metadata-related performance concerns.

### What problem does it solve?

Content authors in XM Cloud lack a unified, in-context tool to validate that their page metadata meets SEO, brand, accessibility, and readability standards before publishing. Keystone solves this by embedding a real-time analysis panel directly into the Pages editor — authors get a score, see categorized issues with severity levels, and can apply AI-generated fixes that write back to Sitecore fields with a single click.

### How it works

1. The extension runs as a **Page Panel** inside Sitecore Pages, subscribing to page context changes via the Marketplace SDK.
2. When a scan runs, it fetches metadata fields (`metadataTitle`, `metadataDescription`, `metadataKeywords`, `ogTitle`, `ogDescription`, `ogImage`) via the **XMC Preview GraphQL API**, plus the rendered page HTML for deeper content analysis.
3. Two analysis streams run **in parallel**:
    - **OpenAI analysis** (`gpt-4o-mini`, deterministic with `temperature: 0, seed: 42`) evaluates SEO, readability, accessibility, and performance.
    - **Sitecore Brand Review API** (`ai.skills.generateBrandReview`) scores content against the configured brand kit with per-field recommendations.
4. Results are merged into a unified score (0–100) with categorized, severity-ranked issues. Score penalties: critical = -8, warning = -4, info = -1 (brand voice capped at -6 total).
5. Authors can drill into each issue, view AI-suggested fixes with diff previews, and click **Apply** — the extension generates a context-aware fix via OpenAI and writes it directly to Sitecore via the **XMC Authoring GraphQL mutation API**.
6. Resolved/ignored issues are tracked by key (`categoryId::title`) and persist across re-scans on the same page. State auto-resets on page navigation.
7. A **Fullscreen Extension** provides a two-step setup wizard: save Marketplace credentials, then select a brand kit through the Sitecore Brand Kits API.

### Architecture

```
Sitecore XM Cloud (Pages Editor)
    |
    |-- Page Panel (/page-panel)
    |       |-- MarketplaceApplication (SDK init + context)
    |       |-- SeoAnalyzer (orchestrator)
    |       |       |-- AuditPanel (score ring + category overview)
    |       |       |-- IssueDetail (drill-down + apply/ignore/undo)
    |       |
    |       |-- XMC Preview GraphQL (read metadata)
    |       |-- XMC Authoring GraphQL (write fixes)
    |       |-- /api/analyze (OpenAI analysis)
    |       |-- /api/ai-fix (OpenAI fix generation)
    |       |-- ai.skills.generateBrandReview (Sitecore AI)
    |
    |-- Fullscreen Extension (/fullscreen-extension)
            |-- Preferences (orchestrator)
            |       |-- SetupWizard (credentials form)
            |       |-- BrandKitSelector (brand kit dropdown)
            |
            |-- /api/tenant-credentials (MongoDB CRUD)
            |-- /api/brandkit (Sitecore Brand Kits API)
```

## Video Link

[Video Demo](https://youtu.be/IJba4eHGaSQ)

## Prerequisites and Dependencies

-   **Sitecore XM Cloud** environment with Pages enabled
-   **Sitecore Marketplace** app registration (for extension point configuration)
-   **Node.js** v20+ and npm
-   **MongoDB** instance (for storing per-tenant credentials and brand kit selection)
-   **OpenAI API key** (for AI-powered analysis and fix generation)
-   **Sitecore AI credentials** (client ID/secret for Brand Review API OAuth — used by the brand kit selector and brand voice analysis)

### Key SDK packages

-   `@sitecore-marketplace-sdk/client` (^0.3.2) — Core client SDK for Sitecore Marketplace
-   `@sitecore-marketplace-sdk/xmc` (^0.4.1) — XM Cloud module (Preview & Authoring GraphQL)
-   `@sitecore-marketplace-sdk/ai` (^0.1.0) — AI module (Brand Review skills)
-   `openai` (^6.27.0) — OpenAI GPT-4o-mini for analysis and fix generation
-   `mongodb` (^7.1.0) — Tenant credentials and brand kit persistence

## Installation instructions

### 1. Clone the repository

```bash
git clone <repository-url>
cd src/marketplace-keystone
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the `src/marketplace-keystone` directory:

```env
# Required
OPENAI_API_KEY=your-openai-api-key
MONGODB_URI=mongodb://localhost:27017
BACKEND_URL=https://flask-taupe-pi.vercel.app # Python backend
```

### 4. Start the development server

```bash
npm run dev
```

This starts Next.js with `--experimental-https` on `https://localhost:3000`.

### 5. Register the extension in Sitecore Marketplace

Configure two extension points in the Sitecore Marketplace portal pointing to your running app:

| Extension Point          | Route                   | Description                            |
| ------------------------ | ----------------------- | -------------------------------------- |
| **Fullscreen Extension** | `/fullscreen-extension` | Tenant credentials and brand kit setup |
| **Page Panel**           | `/page-panel`           | SEO analysis panel in the Pages editor |

> **Note:** Extension point routes cannot be accessed directly in the browser. They must be invoked within the Sitecore XM Cloud environment through the configured extension points.

### Configuration

After registering the extension points:

1. **Open the Fullscreen Extension** in Sitecore to access the Preferences page.
2. **Step 1 — Save Credentials:** Enter your Marketplace client ID and client secret. Click "Save and Unlock Brand Kits". The tenant ID is auto-resolved from the app context (`appContext.resourceAccess`). The credentials are persisted in MongoDB.
3. **Step 2 — Select Brand Kit:** Once credentials are saved, the Brand Kit Selector unlocks. It authenticates with Sitecore OAuth (`client_credentials` grant) and fetches available brand kits from the Sitecore Brand Kits API. Select a brand kit and save — this enables Brand Voice analysis in the Page Panel.

## Usage instructions

### Running a scan

1. Open any page in the **Sitecore Pages** editor.
2. Open the **Page Panel** — the Keystone extension loads and auto-scans on mount.
3. The panel displays an overall score (0–100) with a color-coded status ring:
    - **Green (80–100):** Healthy
    - **Yellow (60–79):** Warning
    - **Red (0–59):** Critical

### Reviewing issues

-   The **Audit Panel** shows all five categories (SEO Health, Brand Voice, Accessibility, Readability, and Performance) with issue counts and severity indicators.
-   Click a category row to drill into the **Issue Detail** view.
-   Each issue displays:
    -   Severity badge (critical / warning / info)
    -   Context showing the problematic value
    -   An AI-suggested fix with an original-vs.-replacement diff preview
-   Brand Voice issues additionally show:
    -   Section score (1–5)
    -   Detailed reason and suggestion
    -   Per-field recommendations sorted by score

### Applying fixes

-   Click **Apply** on an issue — the extension calls `/api/ai-fix` to generate a context-aware fix value (using page HTML + metadata context), then writes it to the corresponding Sitecore field via the XMC Authoring GraphQL mutation.
-   Click **Ignore** to dismiss an issue — it is tracked as resolved and excluded from future re-scans on the same page.
-   Click **Undo** to revert an ignored issue back to unresolved.
-   Click **Run Full Scan** to re-scan — previously resolved issues remain filtered out.
-   The panel automatically resets all state (scan results, resolved issues, view) when you navigate to a different page.

### Field mapping

When applying fixes, the extension maps issue titles to Sitecore field names:

| Issue keyword      | Sitecore field        |
| ------------------ | --------------------- |
| "title" (no "og")  | `metadataTitle`       |
| "meta description" | `metadataDescription` |
| "keyword"          | `metadataKeywords`    |
| "og title"         | `ogTitle`             |
| "og description"   | `ogDescription`       |
| "og image"         | `ogImage`             |

## Comments

**Tech stack:** Next.js 16, React 19, TypeScript, and Tailwind CSS 4. UI components use Sitecore Blok (built on shadcn/ui). The project leverages the Sitecore Marketplace SDK for deep integration with XM Cloud's extension point system, GraphQL APIs, and AI services.

**API Routes:**

-   `POST /api/analyze` — Sends page metadata + HTML (first 8000 chars) to OpenAI `gpt-4o-mini` for multi-category analysis. Returns categorized findings with severity levels.
-   `POST /api/ai-fix` — Generates a fix value for a specific issue using OpenAI with field-type-aware prompts and page HTML context (4000 chars).
-   `GET/POST/PATCH /api/tenant-credentials` — MongoDB CRUD for per-tenant credentials (clientId, clientSecret, brandKitId, brandKitName).
-   `POST /api/brandkit` — Authenticates with Sitecore OAuth and fetches available brand kits from the Sitecore Brand Kits API.
-   `GET /api/brandkit/retrieved` — Looks up the saved brand kit ID for a tenant.

**Database:** MongoDB collection `marketplace-keystone.tenant-credentials` stores per-tenant configuration (tenantId, clientId, clientSecret, brandKitId, brandKitName).

**Brand Voice graceful degradation:** If no brand kit is configured, the Brand Voice category shows a single "unavailable" warning instead of failing — the remaining four categories still run normally.

## Marketplace Configuration

You need to create a new application in App Studio.

-   Deployment URL: https://2026-xm-boys.vercel.app (marketplace-keystone)

-   API access: Sitecore AI APIs, AI Skills APIs

-   Extension Points:
    -   Fullscreen: /fullscreen-extension
    -   Page Panel: /page-panel

## Application Configuration

Go to the Fullscreen view and follow the wizard.

Step 1: Set Up Automation Client Credentials

For your XM Cloud environment, add the corresponding Automation Client ID and Client Secret. [Documentation](https://api-docs.sitecore.com/sai/sites-api/section/authorization/create-an-automation-client)

In the Sitecore Cloud Portal, open Sitecore AI Deploy.
Click `Credentials > Environment > Create credentials > Automation`.
Fill out the automation client details, then click **Create**.
Copy the client ID and client secret because you won't be able to view them again in Sitecore AI Deploy. You'll use them to request a JWT.

Step 2: Brand Kit Selector
Finally, choose your brand from the Brand Kit selector in Sitecore Stream.
