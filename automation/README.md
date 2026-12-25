# Califnco AI Automation — Daily Instagram + WhatsApp Status

Automates posting **1 water purifier product daily** to Instagram with an AI-generated image and AI-generated caption + hashtags, with **zero manual work**. Also includes the **Bonus (+10 pts) WhatsApp Status** workflow using WAHA.

## Files
- `n8n-instagram-daily-workflow.json` — Import directly into n8n (`Workflows → Import from File`).
- `n8n-whatsapp-waha-bonus.json` — Optional bonus workflow posting the same daily item to WhatsApp Status via WAHA.
- `docker-compose.yml` — Starts local `n8n` (port `5678`) and `waha` (port `3000`).
- `sample-products-sheet.csv` — Import into Google Sheets (`Sheet1`) to drive daily product rotation.
- `generate_post_local.py` — Standalone Python test script for caption + image generation.

## Free Stack & Tool Flexibility Rationale
| Step | Primary Free Tool | Zero-Cost Alternative & Why |
|---|---|---|
| Scheduler & Orchestration | **n8n (Docker self-hosted)** | **Make.com** (1,000 free ops/month) if Docker isn't installed locally |
| Product Queue | **Google Sheets** | CSV/Airtable free tier |
| Caption + Hashtags | **Google Gemini 2.0 Flash API** (free tier) | **Groq (Llama 3.3)** free tier |
| Product Image Gen | **Hugging Face Inference API** (`FLUX.1-schnell`) | **Pollinations.ai** (no API key required) if HF quota/rate-limits hit |
| Public Image Hosting | **ImgBB API** (free) | **Cloudinary** free tier (25 credits/mo) — Firebase Storage requires Blaze plan |
| Instagram Publish | **Meta Graph API** (IG Business + FB Page) | — |
| Bonus WhatsApp Status | **WAHA** (Docker open-source) | Use a **secondary WhatsApp number** only |

## Quick Setup
1. **Import `sample-products-sheet.csv`** into Google Sheets and note the Sheet ID from its URL.
2. **Start n8n + WAHA**:
   ```bash
   cd automation
   docker compose up -d
   ```
   Open `http://localhost:5678` and import `n8n-instagram-daily-workflow.json`.
3. **Set environment variables in n8n / `.env`**:
   - `GEMINI_API_KEY` — https://aistudio.google.com/apikey
   - `HF_API_TOKEN` — https://huggingface.co/settings/tokens (Read)
   - `IMGBB_API_KEY` — https://api.imgbb.com
   - `IG_BUSINESS_ACCOUNT_ID` — From Meta Developer Portal (Instagram Graph API)
   - `META_PAGE_ACCESS_TOKEN` — Long-lived Page Access Token with `instagram_content_publish`
4. **Connect Google Sheets OAuth** inside both Google Sheets nodes, replace `REPLACE_WITH_GOOGLE_SHEET_ID`.
5. **Test once manually** (`Test workflow`) to verify the IG post appears, then toggle the workflow **Active** so the daily `10:00 AM IST` cron trigger runs automatically.
6. **Bonus WAHA**: Open `http://localhost:3000/dashboard`, scan the QR code with a **secondary WhatsApp number**, import `n8n-whatsapp-waha-bonus.json`, and activate it.
