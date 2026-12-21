# GridResQ data setup

The Node collector writes parsed shutdown notices to Azure Data Lake Storage Gen2. Azure Data Factory (ADF) independently copies Coimbatore weather into the same private container. The homepage requests both datasets through Express.

## Create the lake and grant access

1. Create a Standard general-purpose v2 storage account. Under Advanced, enable hierarchical namespace. Create a private container named `gridresq`.
2. At the container's Access Control (IAM) screen, assign **Storage Blob Data Contributor** to the developer account running the collector. Install the Azure CLI locally and run `az login` with that account. The backend uses DefaultAzureCredential.
3. For an Azure-hosted backend, enable its system-assigned managed identity and assign it the same container role. For ADF, grant the factory's system-assigned managed identity that role too. If the storage firewall is restricted, allow connectivity from both runtimes. Role assignments can take several minutes to apply.
4. In `backend`, copy `.env.example` to `.env` if the file does not already exist. Set `ADLS_ACCOUNT` to the account name alone and `ADLS_CONTAINER=gridresq`. Keep credentials on the backend. Managed identity and CLI login require no storage key.

[Storage account setup](https://learn.microsoft.com/en-us/azure/storage/blobs/create-data-lake-storage-account) · [Azure identity and storage roles](https://learn.microsoft.com/en-us/azure/storage/blobs/storage-quickstart-blobs-nodejs)

## Collect TNPDCL shutdown notices

Follow the [daily GitHub Actions and Azure load guide](TNPDCL-AZURE.md) for the writer identity, repository settings, and first run.

## Copy Coimbatore weather with Azure Data Factory

1. In ADF Studio, choose **Manage → Linked services → New → HTTP**. Name the service `OpenMeteo`, set the base URL to `https://api.open-meteo.com/`, and use Anonymous authentication. The free noncommercial API needs no key. Azure storage and ADF operations can incur charges.
2. Add an **Azure Data Lake Storage Gen2** linked service for `https://<account>.dfs.core.windows.net`. Choose system-assigned managed identity and test the connection.
3. Under **Author → Datasets**, create an **HTTP / Binary** source dataset using `OpenMeteo`. Set its relative URL to the following single line. GMT and the default metric units match the backend reader.

   ```text
   v1/forecast?latitude=11.0168&longitude=76.9558&current=temperature_2m,precipitation,wind_gusts_10m&timezone=GMT
   ```

4. Create an **ADLS Gen2 / Binary** sink dataset. Set file system to `gridresq`, directory to `weather/coimbatore`, and file name to `latest.json`. The Binary datasets preserve the JSON response as delivered.
5. Create a pipeline containing one **Copy data** activity. Select the HTTP dataset as source, request method GET, and the ADLS dataset as sink. Click **Debug**. Under Monitor, confirm the copy succeeded, then open the blob and check that it contains a `current` object with `time`, `temperature_2m`, `precipitation` and `wind_gusts_10m`.
6. Add an hourly Schedule trigger, activate it, and **Publish all**. Each successful copy refreshes the same blob. This weather setup keeps only the latest response.

[ADF HTTP connector](https://learn.microsoft.com/en-us/azure/data-factory/connector-http) · [Binary copy](https://learn.microsoft.com/en-us/azure/data-factory/format-binary) · [Open-Meteo forecast fields](https://open-meteo.com/en/docs)

## Check the website

With the backend running, open `http://localhost:3000/api/weather`. A successful response contains the model timestamp in UTC, temperature in °C, gust speed in km/h and precipitation in mm. A 503 means the snapshot is unavailable. Check the blob path, IAM assignment, backend account setting and ADF run history.

In a second terminal, run `npm ci` and `npm run dev` from `frontend`, then open the local URL printed by Vite. The homepage displays Coimbatore weather with the model time in IST and refreshes every five minutes. For deployment, route `/api/*` on the website's origin to Express.

