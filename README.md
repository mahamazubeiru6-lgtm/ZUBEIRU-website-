# DataHub Frontend

Production React frontend for the data-sales backend. It includes customer purchasing, authentication, orders and transactions; admin users, packages, notices and withdrawals; agent pricing and sub-agent management; and sub-agent pricing and dashboards.

## Setup

```powershell
npm install
Copy-Item .env.example .env
npm start
```

The DataSite backend defaults to `http://localhost:8000`. For deployment, set `REACT_APP_API_BASE_URL` to the DataSite API, `REACT_APP_MAIN_SITE_URL` to the DataSite frontend, and `REACT_APP_STOREFRONT_DOMAIN` to the DataSite seller-store domain. The tracker reads only this API. If the provider cannot be reached, it shows the last saved DataSite delivery status separately from the customer payment status.

## Validation

```powershell
npm test
npm run build
```

