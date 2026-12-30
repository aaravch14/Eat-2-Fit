# Eat-2-Fit

React menu and demo checkout. Use Node 22.12+ and run `npm ci`, then `npm run dev`. Run `npm test` and `npm run build` before publishing. On Vercel use the Vite preset and dist output.

Edit src/menu.json to schedule dishes by weekday (0 Sunday through 6 Saturday, India time). All six are initially offered daily. Basil filters the available menu locally.

Use sample number 9000000000. No SMS, phone storage, payment or delivery. The QR contains WELCOME10. The 10% offer and 2% rewards are browser-local demo data. Before taking real orders, move price checks, coupon eligibility and balances to an authenticated server and confirm payment before issuing credits.

## Checkout
The standalone demo simulates payment. For Razorpay sandbox on Vercel set VITE_GATEWAY=test, RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (server secrets only for the latter two), enable automatic capture and redeploy. Use only test credentials. Available methods depend on the provider. The API rejects live keys and verifies the signature, captured status, currency and amount. Test gateway checkout excludes browser-only rewards and vouchers. Never treat browser receipts as proof of payment.

Before accepting money, add durable server orders tied to payment IDs, authenticated customer balances, webhook reconciliation and duplicate protection, secure dispatch and address handling. Set a confirmed café pin and phone in src/quote.js. Map distances are radial. The demo discards address text. Friday food prices are halved in India time, before any demo coupon. Delivery costs ₹49 through ₹1,000 after discounts and before credits.
