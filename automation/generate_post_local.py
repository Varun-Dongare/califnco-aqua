"""
Local test runner for Califnco AI Daily Instagram Post Generator.
Useful for testing caption + image generation without Docker/n8n first.

Usage:
  set GEMINI_API_KEY=your_free_gemini_key
  set HF_API_TOKEN=your_free_hf_token
  python automation/generate_post_local.py
"""
import json
import os
import pathlib
import urllib.request
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
CATALOG = json.loads((ROOT / "shared" / "products-catalog.json").read_text(encoding="utf-8-sig"))
OUT_DIR = ROOT / "automation" / "generated"
OUT_DIR.mkdir(exist_ok=True)


def generate_caption(product: dict) -> str:
    api_key = os.environ.get("GEMINI_API_KEY")
    prompt = (
        f"Write a crisp, high-converting Instagram caption for Califnco Water Solutions.\n"
        f"Product: {product['name']}\nCategory: {product['category']}\n"
        f"Price: INR {product['price']}\nDetails: {product['description']}\n"
        "2-3 punchy lines + CTA ('Link in bio / DM for wholesale dealer rates') + 12 hashtags."
    )
    if not api_key:
        return (
            f"Pure water, smarter living with the {product['name']}! 💧\n"
            f"{product['description']}\n"
            f"Starting at ₹{product['price']:,} — link in bio or DM for dealer wholesale pricing!\n\n"
            f"#WaterPurifier #CalifncoAqua #PureWater #ROWaterPurifier #HealthyLiving "
            f"#CleanWater #ChennaiHomes #{product['category']} #HomeAppliances "
            f"#AlkalineWater #WaterTech #SmartHome"
        )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={api_key}"
    payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode()
    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode())
    return data["candidates"][0]["content"]["parts"][0]["text"]


def generate_image(product: dict, out_path: pathlib.Path) -> None:
    prompt = (
        f"Ultra-clean commercial e-commerce studio product photography of {product['name']}, "
        f"{product['category']}, minimalist marble kitchen counter, crystal water droplets, "
        f"soft sunlight, photorealistic, no text, no watermark"
    )
    hf_token = os.environ.get("HF_API_TOKEN")
    if hf_token:
        url = "https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-schnell"
        payload = json.dumps({"inputs": prompt}).encode()
        req = urllib.request.Request(
            url,
            data=payload,
            headers={
                "Authorization": f"Bearer {hf_token}",
                "Content-Type": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            out_path.write_bytes(resp.read())
        return

    # Zero-key fallback: Pollinations.ai
    encoded = urllib.parse.quote(prompt)
    url = f"https://image.pollinations.ai/prompt/{encoded}?width=1024&height=1024&nologo=true"
    req = urllib.request.Request(url, headers={"User-Agent": "CalifncoBot/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        out_path.write_bytes(resp.read())


if __name__ == "__main__":
    item = CATALOG[0]
    caption = generate_caption(item)
    (OUT_DIR / f"{item['sku']}_caption.txt").write_text(caption, encoding="utf-8")
    print("✅ Generated caption:\n")
    print(caption)
    print(f"\nSaved to {OUT_DIR / (item['sku'] + '_caption.txt')}")
    img_path = OUT_DIR / f"{item['sku']}.jpg"
    try:
        generate_image(item, img_path)
        print(f"✅ Generated image saved to {img_path}")
    except Exception as e:
        print(f"⚠️ Image generation skipped ({e}). Set HF_API_TOKEN or check network.")
