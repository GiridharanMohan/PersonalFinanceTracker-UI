# Personal Finance Tracker UI

Responsive Angular 22.3.2 client for [PersonalFinanceTracker](https://github.com/GiridharanMohan/PersonalFinanceTracker). The client uses the Spring REST API at `http://localhost:8080`. Use a local development database with test data.

## Run locally

With Node.js 24.24 or 26.15 and npm 11, run the following from the folder containing package.json.

```sh
npm ci
npm start
```

Start the Spring Boot application separately. Open [localhost:4200](http://localhost:4200) using that exact origin for the configured development CORS policy. Register with an email and password, sign in, then create your account. The account and login are separate resources. All amounts use INR.

## Checks

- `npm test` runs Node tests for category mapping, monthly parameters, password and amount formats, and expense totals.
- `npm run build` compiles strict Angular templates and generates the production build in `dist/tracker/browser`.
- `npm run format` formats source, tests and configuration.
- `npm audit` checks locked dependencies against published advisories.

## API and data boundaries

- The models in `src/app/contracts.ts` match the backend DTOs. Write requests use transactionName, transactionType and transactionCategory. Reads use name, type and category. The server sets the timestamp.
- The dashboard uses the monthly expense breakdown and a page of monthly transactions. The chart sums rounded category amounts in paise. The API does not guarantee newest-first ordering. Use **Transactions → All dates** to check records outside the selected monthly results.
- Pagination sends one-based page numbers. All dates uses the account-scoped paginated endpoint. The client does not fetch an unscoped transaction list.
- No opening balance, estimated savings or income totals are inferred from partial pages. Account deletion also removes the account's transactions and requires typing DELETE.
- The JWT lives in sessionStorage and is removed at sign-out or after an authenticated 401/403. A tab reload preserves the session. Browser session restoration may restore it too. Only the theme preference uses localStorage.
- Authentication headers are restricted to the configured API and excluded from login and registration. The server is responsible for authorization. Do not store secrets in the client.
- For deployment, configure an HTTPS API origin in `src/app/api.ts`, configure the matching server origin, and route unknown frontend paths to index.html. Ensure the server enforces per-user access and protects signing keys before using real financial data.
