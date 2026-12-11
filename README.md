# n8n-nodes-extractivio

This is an [n8n](https://n8n.io) community node for [Extractivio](https://www.extractivio.com). It converts PDF bank and credit card statements into structured transactions, or into CSV, QBO (QuickBooks), OFX, QFX (Quicken), QIF and Xero CSV files, from inside your workflows.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Example workflows](#example-workflows) · [Compatibility](#compatibility) · [Resources](#resources)

## Installation

Follow the [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) and install the package `n8n-nodes-extractivio`.

## Credentials

You need an Extractivio account. The **Free** plan includes 30 API/MCP pages a month (JSON and CSV, bank and credit-card statements only). **Pro** and **Business** add higher limits and accounting formats (QBO, QFX, OFX, QIF, and Xero).

1. Sign in at [extractivio.com](https://www.extractivio.com) and create an API key on your account page. It starts with `ex_`.
2. In n8n, create an **Extractivio API** credential and paste the key.
3. Leave **Base URL** as `https://www.extractivio.com`. Keep the `www`: the address without it redirects, and a redirect can drop the key.

n8n tests the credential by calling `GET /api/v1/usage`.

## Operations

### Statement

| Operation | What it does |
| --- | --- |
| Convert | Sends one PDF (a binary field from a previous node, or a public https URL) to `POST /api/v1/convert`. |

Convert options:

- **Format**: `JSON` returns data, every other format (CSV, OFX, QBO, QFX, QIF, Xero CSV) returns the file in a binary field.
- **Output** (JSON only): one item per transaction (`date`, `description`, `amount`, `balance`, plus `filename` and `currency`) or one item per statement (with `pages`, `balance_check` and `warnings`).
- **Date Order**: set Month First for United States statements and Day First elsewhere, to avoid misread dates such as 03/04.
- **Bank**, **File Name**, **Store Result**: optional. Stored results can be read back with Conversion > Get Many and with the trigger.

Amounts are negative for money out and positive for money in. Only text-based PDFs work: scanned PDFs return a `scanned_pdf` error. Each conversion uses pages from your monthly quota; the statement output also reports `pagesCharged`, `pagesUsed` and `pagesIncluded`.

### Conversion

| Operation | What it does |
| --- | --- |
| Get Many | Lists stored results, newest first (`GET /api/v1/conversions`), with optional **Since** and **Summary Only**. |

### Usage

| Operation | What it does |
| --- | --- |
| Get | Returns the plan, pages used this month and pages included (`GET /api/v1/usage`). |

### Extractivio Trigger

A polling trigger that starts a workflow for every new stored conversion, such as statements that arrive by email import (Business plan) or API conversions made with **Store Result** on.

## Example workflows

**Statements from Gmail to a spreadsheet**: Gmail Trigger (with attachments) → Extractivio (Statement > Convert, JSON, one item per transaction) → Google Sheets (Append Row).

**Statements to QuickBooks**: Google Drive Trigger → Download File → Extractivio (Format: QBO) → send the binary file to your own import step.

**Quota alert**: Schedule Trigger → Extractivio (Usage > Get) → IF `pages_used` is above 80% of `pages_included` → Slack.

## Compatibility

Built with `@n8n/node-cli` and tested against n8n 1.x with `n8nNodesApiVersion` 1. The package has no runtime dependencies.

## Resources

- [Extractivio API documentation](https://www.extractivio.com/developers)
- [OpenAPI specification](https://www.extractivio.com/openapi.json)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- Support: [contact@extractivio.com](mailto:contact@extractivio.com)

## License

[MIT](LICENSE)
