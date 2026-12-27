# AI Money Builder

An AI business workspace with a virtual capital ledger, research, specialist staff, JARVIS voice controls, financial accounts and a connections hub.

## Runtime

The application uses React, Vite and AppDeploy's backend and client SDKs. The AppDeploy environment supplies `@appdeploy/sdk` and `@appdeploy/client`, authentication, AI and database services. A standalone Vite build requires the corresponding SDK runtime to be available.

## Development

Install dependencies with `npm install`. The build command generates desktop app icons and builds the frontend with `npm run build`.

## Integrations

Configure app secrets in AppDeploy as needed. The backend recognizes `NEON_DATABASE_URL`, `BINANCE_API_KEY`, `BINANCE_API_SECRET` and `FINANCE_OWNER_ID`. Secret values are stored separately from source. Binance access is read-only. The application can also use the built-in AppDeploy database.

## Autonomous staff

Sign in, save a business objective and virtual budget, then opt in to daily research. The hourly scheduler checks for due work. Staff produce proposals and require human review. No payments, trades, publishing or customer messages are executed by staff.

## Dashboard

The command dashboard adapts the reference's compact card composition to business operations. All financial figures in the simulation are labeled virtual.

