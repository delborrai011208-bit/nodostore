# Nodo-Store Catalog

A deployable starter for a pearl + crochet catalog with:

- React + TypeScript storefront
- Cloudflare Workers + Static Assets deployment
- Supabase product database
- Admin login
- Add / edit / delete / hide products
- WhatsApp, Telegram, Facebook, and Email contact buttons
- Website FAQ chatbot
- Telegram webhook chatbot endpoint
- WhatsApp Cloud API webhook chatbot endpoint

## 1. Prerequisites

Install:

- Node.js 20+
- npm
- A Cloudflare account
- A Supabase account
- Optional: GitHub account for source control

## 2. Supabase setup

1. Create a Supabase project.
2. Open **SQL Editor**.
3. Run `supabase/schema.sql`.
4. Go to **Authentication > Users**.
5. Create the admin user email/password.
6. Copy:
   - Project URL
   - anon/public key

> Security note: the starter RLS policy allows any authenticated Supabase user to manage products.
> For production with multiple users, create a dedicated `admins` table/claim and restrict write policies to admins only.

## 3. Local environment

Copy:

`.env.example` -> `.env`

Fill:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_WHATSAPP_NUMBER`
- `VITE_TELEGRAM_USERNAME`
- `VITE_FACEBOOK_URL`
- `VITE_CONTACT_EMAIL`

Then:

```bash
npm install
npm run dev
```

Admin portal:

`http://localhost:5173/admin`

## 4. Deploy to Cloudflare

Login:

```bash
npx wrangler login
```

Deploy:

```bash
npm run deploy
```

Cloudflare will provide a `*.workers.dev` address. You can then attach a custom domain.

Cloudflare's current recommended architecture for new React apps is Workers + Vite + Static Assets, which is why this starter uses that model rather than legacy Workers Sites.

## 5. Cloudflare frontend environment variables

For local development, Vite reads `.env`.

For CI/CD, configure the `VITE_*` variables in your build environment because they are embedded into the frontend bundle at build time.

The Supabase **anon/public** key is designed for browser use with Row Level Security. Never put a Supabase service-role key in `VITE_*` variables.

## 6. Telegram chatbot setup

1. Create a bot with Telegram's official BotFather.
2. Save the bot token as a Cloudflare secret:

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
```

3. Create a random webhook secret:

```bash
npx wrangler secret put TELEGRAM_WEBHOOK_SECRET
```

4. Deploy again.
5. Register your webhook with Telegram:

`https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook`

Use your deployed webhook URL:

`https://YOUR_DOMAIN/api/telegram/webhook`

and set the same secret token.

The Worker will reply using the same FAQ logic as the website chatbot.

## 7. WhatsApp chatbot setup

WhatsApp automated replies require the official Meta WhatsApp Cloud API setup, not only a normal WhatsApp click-to-chat link.

You will need from Meta:

- WhatsApp access token
- Phone Number ID
- Webhook verify token
- WhatsApp Cloud API version

Store secrets:

```bash
npx wrangler secret put WHATSAPP_TOKEN
npx wrangler secret put WHATSAPP_PHONE_NUMBER_ID
npx wrangler secret put WHATSAPP_VERIFY_TOKEN
npx wrangler secret put WHATSAPP_API_VERSION
```

Webhook URL:

`https://YOUR_DOMAIN/api/whatsapp/webhook`

Configure both verification (GET) and message events (POST) in the Meta developer dashboard.

Important:
- Production WhatsApp messaging is subject to Meta's current WhatsApp Business Platform rules.
- Business-initiated messages can require approved templates.
- The included webhook demonstrates simple replies to inbound text messages.
- Before production, add signature validation using Meta's app secret and current webhook-signature requirements.

## 8. Website chatbot

The website chatbot is rules-based, so it is free and predictable.

Edit standard answers in:

- `src/lib/chatbot.ts` for browser chat
- `worker/index.ts` for Telegram/WhatsApp

Recommended production improvement: move FAQs into a `faq` database table so the admin can modify answers without editing code.

## 9. Recommended next upgrades

1. Product image upload to Supabase Storage instead of pasting image URLs.
2. Admin-only authorization using custom claims / an admin table.
3. FAQ management page in Admin.
4. Arabic/English language switch with RTL layout.
5. Lead-click analytics per product/channel.
6. Product detail pages with unique URLs.
7. Product availability / stock status.
8. Cloudflare Turnstile on public forms.
9. Proper Meta webhook signature validation.
10. Optional AI assistant using Cloudflare Workers AI or another LLM after the FAQ bot is validated.

## 10. Architecture

Browser
  -> React storefront on Cloudflare
  -> Supabase for product data/auth
  -> WhatsApp/Telegram/Email/Facebook links

Inbound bots
  -> Telegram / WhatsApp
  -> Cloudflare Worker webhook
  -> FAQ logic
  -> automatic reply


## V3
Run the updated `supabase/schema.sql` again. V3 adds editable site content, a Chatbot Tree manager, and direct product photo upload to Supabase Storage (`product-images` bucket). Product photos are managed from Admin > Products & Photos.


## V4 upgrade

Run the UPDATED `supabase/schema.sql` in Supabase SQL Editor before using V4.

V4 adds:
- WhatsApp, Telegram and Facebook brand icons on every product.
- Links automatically appear when the corresponding Admin setting is populated.
- Anonymous, first-party analytics stored in Supabase:
  - unique browser-session visitors
  - page views
  - product views
  - clicks on product image/name
  - channel clicks by WhatsApp / Telegram / Facebook / Email
- Analytics dashboard inside Admin.
- Fully editable chatbot presentation:
  - Instant Help title in EN/AR
  - welcome message in EN/AR
  - fallback message in EN/AR
- Improved chatbot tree. Parent topics can lead to child topics.
- Theme editor in Admin for primary, accent, background, card and text colors.

### Upgrading from V3
1. Back up your existing V3 folder.
2. Extract V4.
3. Copy your working `.env` from V3 into V4.
4. In Supabase SQL Editor, run V4 `supabase/schema.sql`.
5. Run `npm install`.
6. Run `npm run dev` and test locally.
7. Run `npm run build`.
8. Run `npm run deploy`.

### Analytics privacy
V4 does not intentionally collect names, emails, phone numbers, or IP addresses into the analytics table.
It generates a random browser-session ID and records interaction events only.


## V5 upgrade — Cart and Orders

V5 adds:

- Checkbox / "Add to order" on every product.
- Cart counter in the header.
- Quantity controls and removable items.
- Consolidated receipt with line totals and grand total.
- Buyer checkout form.
- Secure Supabase RPC order creation that recalculates product prices from the database.
- New Orders section in Admin.
- Red badge showing how many orders have status `new`.
- Order detail view with customer details, items, quantities and total.
- Order workflow statuses: New, Confirmed, In Progress, Completed, Cancelled.
- Optional new-order email notification through the Cloudflare Worker.

### Upgrade steps

1. Extract V5 to a new folder.
2. Copy your working `.env` from V4 into V5.
3. Run the UPDATED `supabase/schema.sql` in Supabase SQL Editor.
4. Run:
   npm install
5. Test:
   npm run dev
6. Build:
   npm run build
7. Deploy:
   npm run deploy

### Email notification configuration

Orders will work even if email is NOT configured. New orders will still appear in Admin.

To additionally email the admin, the Worker uses Resend. Create/configure an email provider account and then add these Cloudflare Worker secrets:

    npx wrangler secret put SUPABASE_URL
    npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
    npx wrangler secret put RESEND_API_KEY
    npx wrangler secret put ADMIN_EMAIL
    npx wrangler secret put ORDER_FROM_EMAIL

`SUPABASE_SERVICE_ROLE_KEY` must NEVER be placed in `.env` or any `VITE_*` frontend variable.
It belongs only in Cloudflare Worker secrets.

`ORDER_FROM_EMAIL` must be a sender address accepted by your email provider.

After adding/changing Worker secrets, deploy again:

    npm run deploy

### Important

V5 does not include online payment processing. "Place Order" submits an order request to Admin.
This is suitable for confirming the order manually through phone/WhatsApp before fulfillment.


## V5.1 fixes

V5.1 specifically fixes:

1. Store name:
   - Admin > Website Content > "Store name shown on catalog"
   - Save Website Content
   - The catalog header reads this value from `store_settings.brand_name`.

2. Logo:
   - Admin > Website Content > Upload logo
   - Uploads to Supabase Storage bucket `branding-images`
   - After upload, click "Save Website Content".

3. Catalog channels:
   - WhatsApp, Telegram, Facebook, and Email are configured in Admin > Website Content.
   - A status preview shows Configured / Missing.
   - WhatsApp can be entered as `2010...` or `+20...`; the website normalizes it.
   - Telegram can be entered with or without `@`.
   - Channel icons appear on product cards only when their corresponding setting is configured.

4. Order notification email:
   - Set `Admin order-notification email` in Admin > Website Content.
   - The Worker now reads this email from Supabase.
   - You no longer need the `ADMIN_EMAIL` Cloudflare secret.
   - Email still requires an email provider. With the included Resend implementation, configure these Worker secrets:

       npx wrangler secret put SUPABASE_URL
       npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
       npx wrangler secret put RESEND_API_KEY
       npx wrangler secret put ORDER_FROM_EMAIL

   - `ORDER_FROM_EMAIL` must be an address/domain accepted by Resend.
   - `SUPABASE_SERVICE_ROLE_KEY` must never be put in `.env`.

### Upgrade steps

1. Keep V5 as a backup.
2. Extract V5.1.
3. Copy your working `.env` into V5.1.
4. Run the UPDATED `supabase/schema.sql` in Supabase SQL Editor.
5. Run:
   npm install
6. Test locally:
   npm run dev
7. Test Admin:
   - Change store name.
   - Upload logo.
   - Add channel information.
   - Save Website Content.
8. Refresh the catalog.
9. Build and deploy:
   npm run build
   npm run deploy


## V5.2 — Advanced Admin Maintenance

V5.2 adds protected cleanup actions.

- Admin > Orders > select an order > Delete this order permanently.
- Admin > Advanced:
  - Type DELETE to unlock.
  - Delete all Cancelled orders.
  - Clear all analytics logs.

Deleting an order also deletes its related order_items automatically through the database cascade.

### Upgrade
1. Extract V5.2.
2. Copy your working `.env` from V5.1.
3. Run the UPDATED `supabase/schema.sql` in Supabase SQL Editor.
4. `npm install`
5. `npm run dev`
6. Test locally.
7. `npm run build`
8. `npm run deploy`


## V5.3 — Admin-selectable website background

Admin > Theme now supports Solid Color or Background Photo. You can upload/replace a JPG, PNG, or WebP image to the existing `branding-images` bucket, preview it, switch back to solid color without deleting it, or remove the image.

### Upgrade from V5.2
1. Extract V5.3.
2. Copy your working `.env` from V5.2 into V5.3.
3. Run the updated `supabase/schema.sql` in Supabase SQL Editor.
4. Run `npm install`.
5. Run `npm run dev` and test Admin > Theme.
6. Run `npm run build`.
7. Run `npm run deploy`.

Recommended image: landscape JPG/WebP around 1600×1000 px or larger.


## V5.4 — Reviews, feedback moderation and FAQ starter tree

### Product reviews
Each product can now show customer reviews below the product details.

Customers can submit:
- Name
- 1–5 star rating
- Comment

New submissions are **not public immediately**. They enter the Admin review queue as Pending.

### General store feedback
A customer-experience section appears below the catalog and measures:
- Order handling
- Service quality
- Delivery time
- Overall experience

The page shows averages calculated from approved reviews and up to six recent/featured comments.

### Admin moderation
A new **Admin > Reviews** tab provides:
- Pending / Approved / All filters
- Approve
- Unpublish
- Feature / unfeature
- Permanent delete
- Toggle product reviews on/off
- Toggle general store reviews on/off
- Pending-review notification badge

### Privacy / moderation behavior
Only approved reviews are publicly readable. Anonymous/public users can submit reviews but cannot mark them approved or featured.

### Chatbot starter FAQ tree
The updated SQL seeds editable bilingual FAQ branches for:
- Ordering & Customization
- Delivery & Payment
- Products & Care
- Returns & Order Problems
- Availability & Sizing

All FAQ nodes remain editable from **Admin > Chatbot**.

### Upgrade from V5.3
1. Extract V5.4.
2. Copy your working `.env` from V5.3.
3. In Supabase SQL Editor run the UPDATED `supabase/schema.sql`.
4. Open CMD in the V5.4 folder.
5. Run `npm install`.
6. Run `npm run dev`.
7. Test a product review and an overall review. They should appear in Admin > Reviews as Pending and should not be public before approval.
8. Approve them in Admin and refresh the catalog.
9. Review the seeded FAQ content in Admin > Chatbot and edit delivery/payment/return wording to match your real business policy.
10. Run `npm run build`.
11. Run `npm run deploy`.

Important: FAQ answers are starter commercial wording, not fixed policy. Adjust payment methods, delivery promises, return rules and customization terms in Admin before launch.

## V5.5
Admin > Reviews now has independent controls for:
- Show approved product reviews
- Allow product review submissions
- Show approved overall reviews
- Allow overall feedback submissions

This supports Show + Allow, Show Only, or Hide.

Run the updated supabase/schema.sql before deployment.

## V5.6 — Admin-controlled customer accounts & tracking

Admin > Website Content now includes:
- Enable customer accounts, login and My Orders tracking
- Allow customer cancellation

Modes:
1. **Guest checkout** — accounts/tracking hidden and customers can order without signing in.
2. **Accounts + tracking** — login/account required for new orders; customers can track their orders.
3. **Accounts + tracking + cancellation** — customers can also cancel New/Confirmed orders and the admin receives the cancellation email notification.

Run the updated `supabase/schema.sql` before testing V5.6.


## V5.7 — Account required before placing an order

Guest checkout has been removed.

Customers may browse products and add items to the cart without logging in, but they cannot submit the order until they:
1. Create a customer account, or
2. Sign in to an existing account.

After login, the order is linked to that account automatically and appears under **My Account > My Orders**.

The Admin can still independently enable or disable **customer order cancellation**, but customer accounts/order tracking are now mandatory and cannot be turned off.

### Upgrade from V5.6
1. Extract V5.7.
2. Copy your working `.env` from V5.6.
3. Run the updated `supabase/schema.sql`.
4. Run `npm install`.
5. Run `npm run dev`.
6. Test as a logged-out customer: add products to cart and verify checkout asks for Sign in/Create account.
7. Create/sign in to a customer account and verify the order can then be submitted.
8. Run `npm run build`.
9. Run `npm run deploy`.


## V5.8 — Customer account directory in Admin

A new **Admin > Customers** tab provides a customer/account view with:
- Username
- Full name
- Email address
- Phone number
- Account creation date
- Number of orders
- Non-cancelled order value
- Latest order date
- Complete order history
- Search by username, name, email, or phone
- Enable/disable the customer's ability to place new orders

Passwords are never displayed. Passwords remain inside Supabase Auth and are not stored in the Nodo-Store database.

### Ordering access
Disabling a customer's ordering access prevents that account from submitting new orders. The customer can still sign in and see historical orders, so this is intentionally an **ordering restriction**, not a password/account deletion feature.

### Upgrade from V5.7
1. Extract V5.8.
2. Copy your working `.env` from V5.7.
3. Run the updated `supabase/schema.sql` in Supabase SQL Editor.
4. Run `npm install`.
5. Run `npm run dev`.
6. Open Admin > Customers.
7. Create a test customer if needed and confirm customer information and order statistics appear.
8. Test Disable new orders, then try to submit an order from that customer's account.
9. Re-enable the customer and confirm ordering works again.
10. Run `npm run build`.
11. Run `npm run deploy`.


## V5.8.1 — Account functionality validation fixes

This patch corrects issues found during an end-to-end review of the account flow:

- Preserves the original Admin account during migration by registering the oldest existing Supabase Auth user when no admin registry exists.
- Also registers the account matching `admin_notification_email` as Admin.
- Prevents customers from changing their own `ordering_enabled` flag through direct database API calls.
- Adds username availability checking before account creation, giving a clear message when a username already exists.
- Normalizes signup email addresses.
- Shows a clear message to customers when Admin has disabled new ordering.
- Fetches the selected customer's complete order history instead of relying only on the limited Admin Orders cache.
- Ensures older customer orders can still open correctly from Admin > Customers.

### Recommended validation sequence
1. Run the updated `supabase/schema.sql`.
2. Confirm your existing Admin account can still open `/admin`.
3. Create a new customer with a unique username.
4. Try the same username again and confirm a friendly duplicate-username message appears.
5. Sign in using both username and email.
6. Place an order and confirm it appears in My Account and Admin > Customers.
7. Disable ordering for the customer in Admin.
8. Confirm the customer still signs in and sees old orders but cannot place a new one.
9. Re-enable ordering and confirm checkout works again.
10. Test customer cancellation on a New or Confirmed order if cancellation is enabled.


## V5.9 — Customer accounts without email

New customer accounts no longer require an email address.

### Customer account data
Customers register with:
- Username
- Full name
- Mobile number
- Password

Customers sign in with:
- Username
- Password

The mobile number is used internally as the Supabase Auth identity. The customer does not need an email address and no customer verification email is sent.

### Admin account
The existing Admin login remains unchanged:
- Admin email
- Admin password

Do not replace or remove the Admin Auth account.

### IMPORTANT: Supabase setting required before testing V5.9
V5.9 uses Supabase **Phone + Password** authentication for customers.

In Supabase Dashboard:
1. Open **Authentication**.
2. Open **Providers**.
3. Open **Phone**.
4. Enable phone authentication/sign-ups.
5. For the email-free/no-SMS development flow, disable **Confirm Phone / Phone confirmations** if your Supabase project exposes that setting.
6. Save.

If phone confirmation is enabled, Supabase can require an SMS provider/OTP and the customer may not receive an immediate logged-in session. V5.9 detects this and shows a clear message.

### Egyptian mobile numbers
Customers can type a normal Egyptian number such as:
`01012345678`

Nodo-Store converts it internally to:
`+201012345678`

International `+` format is also accepted.

### Compatibility with existing customers
Accounts created before V5.9 can still sign in using their existing username/password. The frontend first attempts the new phone-based login and then falls back to the previous username-to-email account mapping for legacy users.

### Database upgrade
Run the complete V5.9 `supabase/schema.sql` in Supabase SQL Editor before testing the website.

This creates:
- `customer_phone_available`
- `phone_for_customer_username`
- updated customer profile signup trigger
- updated Admin customer directory

### V5.9 test sequence
1. Confirm your current Admin email/password still opens `/admin`.
2. Enable Supabase Phone Auth.
3. Create a test customer using username, full name, mobile number and password only.
4. Verify there is no customer email field.
5. Verify the customer is logged in after signup when phone confirmation is disabled.
6. Sign out.
7. Sign back in using username + password.
8. Add products and place an order.
9. Confirm the order appears in **My Account > My Orders**.
10. Confirm **Admin > Customers** shows username, full name, mobile, date, statistics and order history.
11. Test disable/enable ordering.
12. Test customer cancellation if enabled.
13. Run `npm run build`.
14. Run `npm run deploy`.


## V5.10 — Username/password accounts; phone and email optional

V5.10 replaces the V5.9 phone-auth requirement for **new** customer accounts.

### New customer registration
Required:
- Username
- Full name
- Password

Optional:
- Mobile number
- Email address

A customer may therefore create an account with only:
`username + full name + password`

### Customer login
Customers sign in with:
`username + password`

They do **not** need to enter an email address or mobile number to sign in.

### No Phone Provider required
For V5.10 new customer accounts, you do **not** need to enable Supabase Phone signups and you do **not** need an SMS provider.

V5.10 creates customer Auth users through the Cloudflare Worker using an internal, non-deliverable `.invalid` identifier. This internal identifier is never shown as the customer's contact email and cannot receive mail. Password verification is still performed by Supabase Auth.

### Optional contact data
If the customer supplies a mobile number or email, it is stored in `customer_profiles` for contact purposes. It is not required for authentication.

### Checkout
Account creation does not require a phone number. The order checkout still requests a phone number so the store can contact the customer about the specific order. This can be supplied at checkout even if the account itself has no mobile number.

### Existing accounts
The frontend keeps a legacy login fallback for customers created before V5.10. Do not delete old Auth users or customer profiles.

### Required Cloudflare secrets
These existing secrets are required by the V5.10 account endpoints:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

The service-role key remains inside the Worker and must never be placed in the Vite/browser environment.

### Upgrade steps
1. Upload/deploy the V5.10 website and Worker.
2. In Supabase SQL Editor, run the complete V5.10 `supabase/schema.sql`.
3. Confirm the Worker still has `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
4. Deploy with `npm run deploy`.
5. Hard-refresh the website.
6. Create a test account with username, full name and password only; leave mobile/email blank.
7. Sign out and sign back in using username + password.
8. Add an item and place an order. Enter a phone number at checkout.
9. Check **My Account > My Orders**.
10. Check **Admin > Customers** and confirm blank optional contact fields display correctly.

### Security notes
- Customer passwords are never stored in `customer_profiles`.
- Passwords remain managed by Supabase Auth.
- The browser never receives the Supabase service-role key.
- Login errors are intentionally generic to avoid revealing whether a username exists.
- The internal `.invalid` Auth identifier is not a real customer email address.


## V5.11 — Customer Account Management Console

Admin > Customers is now an account-management console.

Available Admin actions:
- View/search all customer accounts.
- See username, full name, optional mobile/email, Auth user ID, creation date, last sign-in, order count/value and complete order history.
- Edit username, full name, mobile and contact email.
- Enable/disable customer login.
- Enable/disable new ordering independently.
- Reset a customer's password without knowing the old password.
- Detect possible duplicate accounts by matching non-empty phone/email.
- Merge a duplicate into another customer: linked orders transfer to the retained account, then the duplicate login/profile is deleted.
- Delete a customer login/profile while preserving historical orders.
- Existing customer passwords are never displayed.

### V5.11 required deployment order

1. Deploy the V5.11 website/Worker.
2. In Supabase SQL Editor, run **supabase/v5_11_upgrade.sql** completely.
3. Confirm Cloudflare Worker secrets still exist:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Redeploy the Worker after any Cloudflare variable/secret change.
5. Hard-refresh the Admin portal.
6. Open Admin > Customers.

The destructive Auth actions (password reset, account deletion and merging) run only in the Cloudflare Worker using the server-side service-role key. The browser sends the current Admin session token and the Worker verifies `is_admin()` before executing an account-management action.

### Duplicate merge behavior

If Account A is the duplicate and Account B is the account to keep:
- Open Account A.
- In Duplicate Account Handling choose Account B.
- Click **Merge & Remove This Duplicate**.
- All linked orders move from A to B.
- Missing optional phone/email on B may be filled from A.
- A's Auth user/profile is deleted.
- B's password and username are not changed.

### Account deletion behavior

**Delete Customer Account** deletes the customer's login and profile. Existing orders are preserved and detached from the deleted login. Use Merge instead when deleting a duplicate that belongs to another retained account.
