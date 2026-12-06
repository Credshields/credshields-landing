# Handoff page inventory

Source: `../credshields-handoff_2` (export 19 November 2026). Crawled internal `href`s starting at `html/index.html`, then followed every linked HTML page. The crawl matches `pages.json`: **67 page routes**. Sign-in is an external URL (`https://one.credshields.com/login`), not a page in the handoff.

Checked against `src/pages` in this repo on 7 December 2026.

## Summary

The November handoff has 67 internal routes. **65 have an Astro page. 2 do not.**

This branch brings the export into the Astro site: home, platform, resources, sample report, contact, brand kit, the CVE hub, both OWASP pages, and the resource library are real pages. Guides, case studies, and CVE write-ups are dynamic routes (`/guides/[slug]`, `/case-studies/[slug]`, `/research/[slug]`) fed by markup in `src/data/`. Solution and industry pages are present under shorter slugs.

Still open: `/security` (header and footer still link `security.html`) and `/research` (the hub; the eight CVE articles already exist). Sign-in stays on `https://one.credshields.com/login`. Privacy policy and terms were never in the export.

**Status**

- **done** — the Astro page is in place and this pass of work on it is finished.
- **present** — an Astro page exists for this route. The slug may differ from the handoff. This does not prove the handoff markup was copied through; confirm the section content.
- **missing** — no Astro page. Some of these are still linked from the header, footer, or other pages as `*.html`, which will 404.

**46 done, 19 present, 2 missing.**

Handoff HTML lives at `../credshields-handoff_2/html/<file>`. PDFs are the same path under `design/pdf/`.

## Core

| Handoff route | Handoff file | Handoff h1 | Status | Landing page |
|---|---|---|---|---|
| `/` | `html/index.html` | Security that never falls behind | present | `src/pages/index.astro` |
| `/platform` | `html/platform.html` | Start a pentest the day something changes | done | `src/pages/platform.astro` |
| `/services` | `html/services.html` | Penetration testing that goes all the way to the fix | present | `src/pages/services.astro` |
| `/contact` | `html/contact.html` | Start with a scoped assessment | done | `src/pages/contact.astro` |
| `/security` | `html/security.html` | How CredShields secures client data | missing | still linked as `security.html` |
| `/careers` | `html/careers.html` | Let's secure it together | present | `src/pages/careers.astro` |
| `/brand-kit` | `html/brand-kit.html` | Brand brief | done | `src/pages/brand-kit.astro` |
| `/resources` | `html/resources.html` | Pentesting guides, comparisons, and tools | done | `src/pages/resources.astro` |
| `/resource-library` | `html/resource-library.html` | Sample pentest reports, templates, and checklists | done | `src/pages/resource-library.astro` |
| `/sample-report` | `html/sample-report.html` | A full pentest report format, sent on request | done | `src/pages/sample-report.astro` |

## Solutions

Handoff path prefix `/solutions/`. Landing uses shorter slugs.

| Handoff route | Handoff file | Handoff h1 | Status | Landing page |
|---|---|---|---|---|
| `/solutions/web-app-pentesting` | `html/solutions/web-app-pentesting.html` | Web app pentesting that goes past the OWASP checklist | present | `src/pages/web-pentest.astro` |
| `/solutions/mobile-app-pentesting` | `html/solutions/mobile-app-pentesting.html` | Mobile pentesting on the device and the API behind it | present | `src/pages/mobile-pentest.astro` |
| `/solutions/api-security-testing` | `html/solutions/api-security-testing.html` | API testing driven by the schema | present | `src/pages/api-security.astro` |
| `/solutions/cloud-security-review` | `html/solutions/cloud-security-review.html` | Cloud review that follows the attack paths | present | `src/pages/cloud-pentest.astro` |
| `/solutions/red-team-engagement` | `html/solutions/red-team-engagement.html` | Objective based red teaming, with the detection story included | present | `src/pages/red-team.astro` |
| `/solutions/devsecops-integration` | `html/solutions/devsecops-integration.html` | Security that runs inside the pipeline | present | `src/pages/devsecops.astro` |
| `/solutions/source-code-review-and-sast` | `html/solutions/source-code-review-and-sast.html` | Code review that follows the paths a scanner cannot | present | `src/pages/code-review-sast.astro` |
| `/solutions/ai-and-llm-appsec` | `html/solutions/ai-and-llm-appsec.html` | Pentesting what AI features just added | present | `src/pages/ai-llm-security.astro` |
| `/solutions/compliance-readiness` | `html/solutions/compliance-readiness.html` | Pentest evidence the auditor accepts the first time | present | `src/pages/compliance.astro` |

## Industries

| Handoff route | Handoff file | Handoff h1 | Status | Landing page |
|---|---|---|---|---|
| `/industries/finance-and-fintech` | `html/industries/finance-and-fintech.html` | Security testing for teams that move other people’s money | present | `src/pages/fintech-security.astro` |
| `/industries/saas-and-enterprise` | `html/industries/saas-and-enterprise.html` | Pass enterprise security review without stalling the roadmap | present | `src/pages/saas-security.astro` |
| `/industries/healthcare-and-life-sciences` | `html/industries/healthcare-and-life-sciences.html` | Testing for systems that hold patient data | present | `src/pages/healthcare-security.astro` |
| `/industries/edtech` | `html/industries/edtech.html` | Security testing for platforms holding student data | present | `src/pages/industry-edtech.astro` |
| `/industries/e-commerce-and-retail` | `html/industries/e-commerce-and-retail.html` | Testing for storefronts where a logic flaw costs margin | present | `src/pages/industry-ecommerce.astro` |
| `/industries/public-sector-and-govtech` | `html/industries/public-sector-and-govtech.html` | Testing that meets the standard a government buyer names | present | `src/pages/industry-govtech.astro` |
| `/industries/gaming-and-digital-assets` | `html/industries/gaming-and-digital-assets.html` | Where the economy is the target | present | `src/pages/gaming-security.astro` |

## Research

| Handoff route | Handoff file | Handoff h1 | Status | Landing page |
|---|---|---|---|---|
| `/research` | `html/research.html` | Research behind the testing | missing | CVE pages exist; the hub page does not |
| `/owasp-smart-contract-top-10-2026` | `html/owasp-smart-contract-top-10-2026.html` | OWASP Smart Contract Top 10 2026 | done | `src/pages/owasp-2026.astro` |
| `/owasp-smart-contract-top-10-2025` | `html/owasp-smart-contract-top-10-2025.html` | OWASP Smart Contract Top 10 2025 | done | `src/pages/owasp-2025.astro` |
| `/cve-research` | `html/cve-research.html` | Disclosures from CredShields researchers | done | `src/pages/cve-research.astro` |
| `/research/cve-2017-2458` | `html/research/cve-2017-2458.html` | CVE-2017-2458 | done | `src/pages/research/[slug].astro` |
| `/research/cve-2017-7062` | `html/research/cve-2017-7062.html` | CVE-2017-7062 | done | `src/pages/research/[slug].astro` |
| `/research/cve-2017-7063` | `html/research/cve-2017-7063.html` | CVE-2017-7063 | done | `src/pages/research/[slug].astro` |
| `/research/cve-2026-102295` | `html/research/cve-2026-102295.html` | CVE-2026-102295 | done | `src/pages/research/[slug].astro` |
| `/research/cve-2026-102576` | `html/research/cve-2026-102576.html` | CVE-2026-102576 | done | `src/pages/research/[slug].astro` |
| `/research/cve-2026-105447` | `html/research/cve-2026-105447.html` | CVE-2026-105447 | done | `src/pages/research/[slug].astro` |
| `/research/cve-2026-106033` | `html/research/cve-2026-106033.html` | CVE-2026-106033 | done | `src/pages/research/[slug].astro` |
| `/research/cve-2026-10753` | `html/research/cve-2026-10753.html` | CVE-2026-10753 | done | `src/pages/research/[slug].astro` |

## Guides

These are the handoff guide articles. `src/pages/guides/[slug].astro` renders each one. The older `src/pages/what-is-ptaas.astro` page is a separate article and is not this handoff page.

| Handoff route | Handoff file | Handoff h1 | Status | Landing page |
|---|---|---|---|---|
| `/guides/what-is-ptaas` | `html/guides/what-is-ptaas.html` | What is PTaaS? | done | `src/pages/guides/[slug].astro` |
| `/guides/cvss-explained` | `html/guides/cvss-explained.html` | CVSS explained | done | `src/pages/guides/[slug].astro` |
| `/guides/dast-vs-sast-vs-iast` | `html/guides/dast-vs-sast-vs-iast.html` | DAST vs SAST vs IAST | done | `src/pages/guides/[slug].astro` |
| `/guides/dora-threat-led-penetration-testing` | `html/guides/dora-threat-led-penetration-testing.html` | DORA threat led penetration testing, explained | done | `src/pages/guides/[slug].astro` |
| `/guides/hipaa-penetration-testing-requirements` | `html/guides/hipaa-penetration-testing-requirements.html` | HIPAA penetration testing requirements | done | `src/pages/guides/[slug].astro` |
| `/guides/iso-27001-penetration-testing-requirements` | `html/guides/iso-27001-penetration-testing-requirements.html` | ISO 27001 penetration testing requirements | done | `src/pages/guides/[slug].astro` |
| `/guides/pci-dss-11-4-penetration-testing` | `html/guides/pci-dss-11-4-penetration-testing.html` | PCI DSS Requirement 11.4, in plain terms | done | `src/pages/guides/[slug].astro` |
| `/guides/pentest-for-soc-2-type-ii-checklist` | `html/guides/pentest-for-soc-2-type-ii-checklist.html` | The pentest checklist for SOC 2 Type II | done | `src/pages/guides/[slug].astro` |
| `/guides/pentest-vs-vulnerability-scan` | `html/guides/pentest-vs-vulnerability-scan.html` | Pentest vs vulnerability scan | done | `src/pages/guides/[slug].astro` |
| `/guides/soc-2-penetration-testing-requirements` | `html/guides/soc-2-penetration-testing-requirements.html` | SOC 2 penetration testing requirements | done | `src/pages/guides/[slug].astro` |
| `/guides/soc-2-pentest-cost` | `html/guides/soc-2-pentest-cost.html` | How much does a SOC 2 pentest cost? | done | `src/pages/guides/[slug].astro` |
| `/guides/what-is-a-pentest-report` | `html/guides/what-is-a-pentest-report.html` | What is a pentest report? | done | `src/pages/guides/[slug].astro` |
| `/guides/what-is-bola` | `html/guides/what-is-bola.html` | What is BOLA? | done | `src/pages/guides/[slug].astro` |
| `/guides/what-is-continuous-pentesting` | `html/guides/what-is-continuous-pentesting.html` | What is continuous penetration testing? | done | `src/pages/guides/[slug].astro` |

## Case studies

There is no `/case-studies` index in the handoff. Cards link straight to these routes, including from `/platform#cases`.

| Handoff route | Handoff file | Handoff h1 | Status | Landing page |
|---|---|---|---|---|
| `/case-studies/agricultural-marketplace-platform` | `html/case-studies/agricultural-marketplace-platform.html` | 1 shared API key exposed every farmer’s data | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/aws-cloud-security-audit` | `html/case-studies/aws-cloud-security-audit.html` | 42 findings across a full AWS environment | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/capx-ai` | `html/case-studies/capx-ai.html` | Capx AI: a critical SSRF, fully closed before launch | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/cefi-exchange-platform` | `html/case-studies/cefi-exchange-platform.html` | Security for a high volume exchange | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/coworking-marketplace-platform` | `html/case-studies/coworking-marketplace-platform.html` | A coworking marketplace, reviewed in full | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/crypto-exchange-backoffice-security` | `html/case-studies/crypto-exchange-backoffice-security.html` | 46 findings, behind the trading screen | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/crypto-market-making-infrastructure` | `html/case-studies/crypto-market-making-infrastructure.html` | 10 AWS regions, 1 phishing campaign, no breaches | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/custody-security-simulation` | `html/case-studies/custody-security-simulation.html` | 5 live attack scenarios, no successful breaches | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/defi-lending-platform` | `html/case-studies/defi-lending-platform.html` | Web, API, and cloud, reviewed as one system | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/enterprise-mobile-and-web-security-program` | `html/case-studies/enterprise-mobile-and-web-security-program.html` | 14 products, 1 enterprise wide security programme | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/gasless-payment-relay-layer` | `html/case-studies/gasless-payment-relay-layer.html` | Caught on testnet, before the relay went live | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/holmes-ai` | `html/case-studies/holmes-ai.html` | Holmes AI: 50 findings, 48 closed on retest | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/real-estate-tokenization-platform` | `html/case-studies/real-estate-tokenization-platform.html` | 2 platforms, 28 findings, before onboarding began | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/sports-data-and-betting-analytics` | `html/case-studies/sports-data-and-betting-analytics.html` | Security for data that moves markets | done | `src/pages/case-studies/[slug].astro` |
| `/case-studies/web3-wallet-platform` | `html/case-studies/web3-wallet-platform.html` | Security for a wallet holding other people’s assets | done | `src/pages/case-studies/[slug].astro` |

## Linked, but not a handoff page

| Link | What it is |
|---|---|
| `https://one.credshields.com/login` | Sign in. External. Header in the landing site already uses this URL. |
| `https://solidityscan.com/` | Smart contract product. External. |
| `https://solidityscan.com/web3hackhub` | Web3HackHub. External. |
| Privacy policy, terms of service | Named in the handoff notes and form copy. No page file and no route. |
| Resources “Coming soon” cards | Pentest readiness assessment, security glossary, and comparison cards (Cobalt, XBOW, Aikido, and others). No handoff HTML. The landing site already has `pentest-readiness.astro` and `security-glossary.astro`. |

## Landing pages that are not in the handoff crawl

These exist in `src/pages` and were not routes in the 19 November export:

- `about.astro`
- `compliance-guides.astro` (an older hub; the handoff guides now live at `/guides/*`)
- `events.astro`
- `faq.astro`
- `pentest-readiness.astro`
- `recently-audited.astro`
- `security-glossary.astro`
- `smart-contract-audits.astro`
- `web3-ecosystem.astro`
- `web3-security.astro`
- `why-us.astro`

## Missing routes, grouped for agents

1. Trust and hubs: `/security`, `/research`
