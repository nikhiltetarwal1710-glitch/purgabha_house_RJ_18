# PURGABHA HOUSE RJ 18 — Website starter

This is a responsive front-end prototype using the 7 uploaded product photos.

## Run locally
Open `index.html` in a browser, or use VS Code Live Server.

## Included in this prototype
- Home, Explore, Help & Support pages
- Product cards and product details
- Category/search/sort controls
- Cart and size selection
- WhatsApp checkout link (disabled until the owner adds a number)
- Owner preview: add products, update stock, delete products
- Owner setting to add/change the WhatsApp number
- Local browser storage for prototype data

## Important before public launch
This is a front-end prototype, NOT a production-ready store:
- Customer profile is saved only in the current browser; it is not secure account authentication.
- Owner access is not protected in this preview. Do not publish it with real business data.
- Product, stock, settings and checkout-session data use localStorage, not a shared database.
- The owner dashboard must be protected with Firebase Authentication and Firestore Security Rules before deployment.
- Product image upload and cloud storage still need Firebase Storage integration.
- Real order records and inventory updates across devices need a trusted backend/Firestore transaction.
- WhatsApp checkout opens a prefilled message. The customer must send it in WhatsApp; opening it is not an order confirmation.
- Prices and stock start at zero intentionally. Add the actual details in the owner preview.

## Next integration stage
Create a Firebase project, enable Email/Password Authentication, create Firestore and Storage, then add the Firebase web app config. Connect owner role checks through a server-controlled role/custom claim or secure owner allowlist. Never rely on a hidden button or client-side password to secure admin access.
