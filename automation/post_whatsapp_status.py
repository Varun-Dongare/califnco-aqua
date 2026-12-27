"""
Bonus (+10 pts): Post a Califnco Aqua product to WhatsApp Status via local WAHA Docker.
Uses ONLY a secondary WhatsApp number!

Prerequisites:
  1. cd automation && docker compose up -d waha
  2. Open http://localhost:3000/dashboard -> Start session 'default' -> Scan QR with secondary number
  3. Run:
       python automation/post_whatsapp_status.py
     (Uses generated automation/generated/CFN-PUR-101_caption.txt + public ImgBB URL or local image)
"""
import base64
import json
import os
import pathlib
import urllib.request
import urllib.error

ROOT = pathlib.Path(__file__).resolve().parent.parent
WAHA_URL = os.environ.get("WAHA_URL", "http://localhost:3000").rstrip("/")
WAHA_API_KEY = os.environ.get("WAHA_API_KEY", "califnco_waha_local_key")
SESSION = os.environ.get("WAHA_SESSION", "default")

# Load optional image URL / caption from catalog + generated files
CATALOG = json.loads((ROOT / "shared" / "products-catalog.json").read_text(encoding="utf-8-sig"))
item = CATALOG[0]
caption_file = ROOT / "automation" / "generated" / f"{item['sku']}_caption.txt"
caption = (
    caption_file.read_text(encoding="utf-8").strip()
    if caption_file.exists()
    else (
        f"💧 Featured Today: {item['name']}\n"
        f"Price: ₹{item['price']:,}\n"
        f"{item['description']}\n\n"
        "Order on Califnco Aqua!"
    )
)

# Read optional ImgBB public URL from env, otherwise embed crisp studio photo as base64
image_url = os.environ.get("WAHA_IMAGE_URL", "").strip()
if image_url:
    file_payload = {"mimetype": "image/jpeg", "filename": "product.jpg", "url": image_url}
else:
    img_path = ROOT / "shared" / "product-images" / item["image"]
    b64 = base64.b64encode(img_path.read_bytes()).decode("ascii")
    file_payload = {"mimetype": "image/jpeg", "filename": item["image"], "data": b64}

payload = json.dumps({"file": file_payload, "caption": caption}).encode("utf-8")
req = urllib.request.Request(
    f"{WAHA_URL}/api/{SESSION}/status/image",
    data=payload,
    method="POST",
    headers={
        "Content-Type": "application/json",
        "X-Api-Key": WAHA_API_KEY,
    },
)

try:
    with urllib.request.urlopen(req, timeout=30) as resp:
        print(f"✅ WhatsApp Status posted! HTTP {resp.status}")
        print(resp.read().decode("utf-8", errors="replace")[:400])
except urllib.error.HTTPError as e:
    print(f"❌ WAHA HTTP {e.code}: {e.read().decode('utf-8', errors='replace')[:400]}")
except Exception as e:
    print(f"❌ Could not reach WAHA at {WAHA_URL}: {e}")
    print("Make sure Docker Desktop is running and you ran: cd automation && docker compose up -d waha")
