# Make.com Setup Guide — Daily AI Instagram Automation (No Docker Needed!)

Because Docker Desktop is not required with **Make.com** (1,000 free ops/month, explicitly allowed in the assignment PDF under *"Tool Flexibility & Free Tiers"*), you can build and activate the full **25-point mandatory daily Instagram automation** in ~15 minutes.

> **Alternative note for submission:** *"Used Make.com free tier instead of self-hosted n8n Docker (Docker not installed locally), `gemini-3.5-flash-lite` (Google deprecated 2.0/2.5 Flash for new keys), and Pollinations.ai (zero-key, zero-card) because Hugging Face Inference Providers retired `hf-inference` for FLUX/SDXL (`410`) and now requires a credit card for `fal-ai` (`402`). Same daily schedule, Google Sheets queue, AI captions, AI images, ImgBB hosting, and Meta Graph API publishing — 100% ₹0 cost."*

---

## Step 1 — Free Accounts & Keys Needed (₹0)
1. **Make.com** — https://www.make.com (Free plan)
2. **Google Sheet** — Upload `automation/sample-products-sheet.csv` to Google Drive → Open with Google Sheets → copy the Sheet ID from the URL (`/d/<SHEET_ID>/edit`). Rename tab to **`Sheet1`**.
3. **Gemini API Key (Free)** — https://aistudio.google.com/apikey
4. **ImgBB API Key (Free)** — https://api.imgbb.com *(public HTTPS hosting; Firebase Storage is not free)*
5. **AI Image Generator** — **Pollinations.ai** *(zero API key needed!)* OR **Hugging Face** Read token (`https://huggingface.co/settings/tokens`, `FLUX.1-schnell`).
6. **Instagram Business/Creator Account** linked to a **Facebook Page** (required by Meta Graph API).

---

## Step 2 — Build the 6-Module Make.com Scenario
Create a new Scenario named **`Califnco Daily Instagram AI Post`**, and connect these 6 modules in a line:

### Module 1 — Google Sheets: `Search Rows`
- **Connection:** Sign in with Google.
- **Spreadsheet:** Select your uploaded `sample-products-sheet` (`Sheet1`).
- **Filter:** Column `posted` **Equal to** `FALSE`.
- **Maximum number of returned rows:** **`1`** *(crucial: posts 1 product per day!)*.

### Module 2 — HTTP: `Make a request` *(Gemini AI Caption + 12 Hashtags)*
- **URL:** `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=YOUR_GEMINI_API_KEY`
- **Method:** `POST`
- **Headers:** `Content-Type` = `application/json`
- **Body type:** `Raw` → `JSON (application/json)`
- **Request content:**
```json
{
  "contents": [{
    "parts": [{
      "text": "Write a crisp, high-converting Instagram caption for Califnco Water Solutions.\nProduct: {{1.name}}\nCategory: {{1.category}}\nPrice: INR {{1.price}}\nHighlight: {{1.description}}\n\nRules: 2-3 punchy lines with subtle emojis, 1 call-to-action line mentioning 'Link in bio / DM for dealer wholesale rates', followed by exactly 12 relevant hashtags on a new line. Return ONLY the caption text."
    }]
  }]
}
```
- **Parse response:** **Yes**
- Caption output field: `{{2.data.candidates[1].content.parts[1].text}}`

### Module 3 — HTTP: `Get a file` *(AI Product Image — Zero-Key Pollinations.ai)*
- **URL:**
  `https://image.pollinations.ai/prompt/Ultra-clean%20luxury%20commercial%20studio%20product%20photo%20of%20{{encodeURL(1.name)}}%20modern%20{{encodeURL(1.category)}}%20on%20white%20marble%20kitchen%20counter%2C%20crystal%20water%20droplets%2C%20soft%20sunlight%2C%20photorealistic%2C%20no%20text%2C%20no%20watermark?width=1024&height=1024&nologo=true`
- *(Tip: Hugging Face `FLUX.1-schnell` can also be used with `Authorization: Bearer YOUR_HF_TOKEN`.)*

### Module 4 — HTTP: `Make a request` *(Upload to ImgBB for Public HTTPS URL)*
- **URL:** `https://api.imgbb.com/1/upload?key=YOUR_IMGBB_API_KEY`
- **Method:** `POST`
- **Body type:** `Multipart/form-data`
- **Field:** Key = `image`, Field type = `File`, File = **`HTTP - Get a file`** (output of Module 3)
- **Parse response:** **Yes**
- Public image URL: `{{4.data.data.url}}`

### Module 5 — Instagram for Business: `Create a Photo Post` *(native Make.com module!)*
- **Connection:** Connect your Facebook account linked to your **Instagram Business** account.
- **Photo URL:** `{{4.data.data.url}}`
- **Caption:** `{{2.data.candidates[1].content.parts[1].text}}`
- *(Make.com handles Meta Graph API container creation + 10s wait + publish automatically!)*

### Module 6 — Google Sheets: `Update a Row`
- **Row number:** `{{1.__ROW_NUMBER__}}`
- Set:
  - `posted` = `TRUE`
  - `post_id` = `{{5.id}}`
  - `posted_at` = `{{now}}`
  - `image_url` = `{{4.data.data.url}}`

---

## Step 3 — Schedule & Test for Your Recording
1. Click the **clock icon** on Module 1 → **Every day** at **`10:00`** (`Asia/Kolkata`).
2. Click **Run once** to publish your first real Instagram post right now!
3. Toggle the Scenario switch at bottom-left to **`ON`**.
4. **During your 2:40 screen recording**, show:
   - The Make.com **Schedule** (`Every day 10:00`) + **History** tab showing the completed run
   - The updated row in Google Sheets (`posted = TRUE`, `post_id`, `image_url`)
   - The **live Instagram post** showing the AI-generated image + caption + 12 hashtags!

---

## Quick EmailJS + TextBee Checklist (3 pts)
- **EmailJS** (https://www.emailjs.com — 200 free emails/mo):
  1. Connect Gmail → copy `SERVICE_ID`.
  2. Create template with `{{to_email}}`, `{{to_name}}`, `{{subject}}`, `{{message}}` → copy `TEMPLATE_ID`.
  3. Account → copy `PUBLIC_KEY`.
  4. Add `VITE_EMAILJS_*` in **Vercel (`califnco-aqua_mk_1`)** and `EXPO_PUBLIC_EMAILJS_*` in `mobile-app/.env`.
- **TextBee** (https://textbee.dev — free Android SMS gateway):
  1. Sign up → install TextBee APK on Android → link device → copy `DEVICE_ID` & `API_KEY`.
  2. Add `VITE_TEXTBEE_*` in **Vercel** and `EXPO_PUBLIC_TEXTBEE_*` in `mobile-app/.env`.
- Redeploy Vercel + reload Expo Go (`r`).
