# CampusPay HTML/CSS/JS + Node backend

## Requirements
Install Node.js LTS from https://nodejs.org/ (no Python needed).

## Run
1. Open this folder in VS Code.
2. VS Code Terminal > New Terminal.
3. Run `npm install`
4. Run `npm start`
5. Open http://localhost:3000 in your browser.

This Express server serves the frontend and backend together. You do not need Live Server for this version. Live Server alone cannot run the API/backend; using the Node server at localhost:3000 is the easiest setup.

Demo admin login: USN `ADMIN`, password `Admin@12345`.
Admin can add student accounts (initial password `Student@123`) and assign fees.
Students can register, log in, view fee totals and history, and record simulated payments.

## Data
`data.json` is created on first run and stores demo users, fees and payments.

## Critical security/payment notes
This is a classroom prototype, not production-ready SaaS. It stores demo passwords in plain text, has no real session/auth protection or role authorization, and payments are simulated. Do not use real student or bank data. Before production, implement hashed passwords, secure sessions/JWT, authorization middleware, validation, CSRF/rate limiting, HTTPS, backups, audit logs, college tenancy, privacy/security review, and a real gateway integration with server-side signature/webhook verification. A QR link/payment gateway UI alone never confirms actual payment.
