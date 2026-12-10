# BLUEMOON MUSIC — Free-First Deployment & Configuration Guide

**Brand:** BLUEMOON MUSIC (`BLUEMOON CK ENTERPRISES`, Hojai, Assam, India)
**Tagline:** Your Music. Your Mood. Your World.

## 1. Architecture Overview (Zero Mandatory Initial Cost)
- **Frontend & SPA Routing:** React 19 + Vite + Tailwind CSS (deployable free on Cloudflare Pages, Vercel, or Firebase Hosting).
- **Database & Authentication:** Firebase Firestore & Firebase Authentication (`firebase-applet-config.json`), protected by server-enforced `firestore.rules`.
- **Authorized Audio Engine:**
  - Built-in 16-bit PCM WAV multi-voice audio synthesizer for `bluemoon://synth/<songId>` tracks.
  - Supports external authorized HTTPS audio URLs (e.g., **Cloudflare R2 Free Tier** — 10 GB storage, zero egress fees — or Wikimedia Commons / Internet Archive CC audio).

## 2. Admin Account & Email/Password Setup
1. **Primary Admin Access:** Sign in with Google using `blumoonckenterprises@gmail.com` (pre-authorized in `firestore.rules`) to access `/admin`.
2. **Optional Email/Password Sign-In:** To enable Email/Password registration and password reset in addition to Google Sign-In:
   - Open [Firebase Console](https://console.firebase.google.com/) -> **Authentication** -> **Sign-in method**.
   - Enable **Email/Password**.
   - Add your production custom domain under **Authentication -> Settings -> Authorized domains**.

## 3. Cloudflare Pages Deployment (Free Tier)
1. Connect your repository to **Cloudflare Pages**.
2. Build command: `npm run build`
3. Build output directory: `dist`
4. Add a `_redirects` rule (or Cloudflare Pages SPA fallback) `/* /index.html 200` so direct links to `/admin`, `/explore`, `/assamese`, etc. serve the React SPA.
5. Attach your custom domain in **Cloudflare Pages -> Custom Domains** (free SSL included).

## 4. Cloudflare R2 Free Tier Audio Storage (Optional)
1. Create a public R2 bucket in Cloudflare (10 GB/month free, zero egress fees).
2. Upload only authorized original, Creative Commons, or Public Domain `.mp3`/`.ogg`/`.wav` files.
3. Configure CORS on the R2 bucket to allow `GET` requests from your domain.
4. Paste the public `https://...` audio URL into **Admin Dashboard -> Music -> Add/Edit Song** or import in bulk via CSV.

## 5. Free-Tier Limits & Future Expansion
- **Firestore Spark Plan Limits:** 50k reads/day, 40k writes/day. BLUEMOON MUSIC keeps all 720 core catalog records bundled efficiently and writes to Firestore only on Admin edits, CSV imports, playlists, favorites, history, and verified sessions.
- **Payments & Subscriptions:** Premium plans submit payment references in `pending_verification` state until an Admin (or future Razorpay/UPI webhook) verifies payment confirmation.
- **Google AdSense:** Add your `ca-pub-...` Publisher ID in `/admin -> Settings` and ad slot IDs in `/admin -> Ads` once your custom domain is approved by AdSense.
