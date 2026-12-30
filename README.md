# Eat-2-Fit

React menu and demo checkout. Use Node 22.12+ and run `npm ci`, then `npm run dev`. Run `npm test` and `npm run build` before publishing. On Vercel use the Vite preset and dist output.

Edit src/menu.json to schedule dishes by weekday (0 Sunday through 6 Saturday, India time). All six are initially offered daily. Basil filters the available menu locally.

Use sample number 9000000000. No SMS, phone storage, payment or delivery. The QR contains WELCOME10. The 10% offer and 2% rewards are browser-local demo data. Before taking real orders, move price checks, coupon eligibility and balances to an authenticated server and confirm payment before issuing credits.
