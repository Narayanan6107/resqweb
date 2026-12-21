# Daily TNPDCL load to Azure

GitHub Actions runs one Node job daily at 00:47 UTC (06:17 IST). The job validates the notice table, writes a timestamped JSON file under `shutdowns/history/YYYY/MM/DD/`, then replaces `shutdowns/latest.json`. A source or parsing failure leaves the published file intact. Express reads that file for the homepage and Grid News.

## One-time Azure setup

1. Create or select a Standard GPv2 storage account with hierarchical namespace enabled. Create a private container named `gridresq`. Both the GitHub runner and your website backend need network access to the storage endpoint.
2. In Microsoft Entra ID → App registrations, create a single-tenant application. Record the application (client) ID and directory (tenant) ID. Copy the subscription ID from the storage account's Overview.
3. Under the application's **Certificates & secrets → Federated credentials**, add a **GitHub Actions** credential for your GitHub organization/username, repository and **Branch**. Enter the exact default branch name. Use the default Azure token exchange audience. This allows short-lived sign-in.
4. On the container's **Access control (IAM)** page, grant the application's service principal **Storage Blob Data Contributor**. Grant your website backend's managed identity **Storage Blob Data Reader**. For local viewing, give your Azure CLI user the reader role and run `az login`.

## GitHub configuration

Open **Settings → Secrets and variables → Actions**. Enter these repository values.

| Type | Name | Value |
| --- | --- | --- |
| Variable | AZURE_CLIENT_ID | Application ID from step 2 |
| Variable | AZURE_TENANT_ID | Directory ID |
| Variable | AZURE_SUBSCRIPTION_ID | Azure subscription ID |
| Variable | ADLS_ACCOUNT | Storage account name only |
| Variable | ADLS_CONTAINER | Optional, defaults to gridresq |
| Secret | TNPDCL_SCHEDULE_URL | Direct HTTPS utility export returning an HTML results table |
| Secret | TNPDCL_API_KEY | Optional bearer token, only if required by that export |

The supported source has table headers for circle, date, affected areas, start time and end time, with optional feeder and substation. The public interactive shutdown page requires verification. Obtain a compatible unattended export from TNPDCL before enabling the schedule. A Gemini key alone cannot supply that export.

## Activate and verify

1. Publish the project including `.github/workflows/tnpdcl.yml` and the backend lockfile to the repository's default branch. Enable GitHub Actions.
2. Choose **Actions → Publish TNPDCL shutdowns → Run workflow** on the default branch. Check the record count in the final step. For sign-in errors check branch and identity IDs. For a storage 403 check container IAM and firewall access.
3. Open the container in Azure Storage Browser. Compare the latest file's `lastSuccess` and record count with the dated history file. Subsequent scheduled runs can start later than the target time depending on runner availability.
4. Configure the Express host with the same `ADLS_ACCOUNT` and `ADLS_CONTAINER`. For local testing set these in `backend/.env`, then run `npm ci` and `npm start` in `backend`. Visit `/api/shutdowns` and compare `lastSuccess` with the blob. Homepage and Grid News filter the returned records to Coimbatore. The web host only needs read access.

GitHub runner usage and ADLS storage/operations are billed under their respective plans. The Azure weather pipeline is documented in [AZURE-SETUP.md](AZURE-SETUP.md).
