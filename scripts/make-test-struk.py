from PIL import Image, ImageDraw, ImageFont
import os

os.makedirs("test-assets", exist_ok=True)

W, H = 800, 1000
img = Image.new("RGB", (W, H), "white")
d = ImageDraw.Draw(img)

font_path = "C:/Windows/Fonts/arial.ttf"
font = ImageFont.truetype(font_path, 28)
font_b = ImageFont.truetype(font_path, 32)

lines = [
    "INDOMARET",
    "Jl. Sudirman No. 12 Jakarta",
    "-----------------------------",
    "TELUR AYAM 1 KG            28000",
    "MINYAK GORENG 2L           24000",
    "BERAS PREMIUM 5KG          82000",
    "GULA PASIR 1KG             18000",
    "-----------------------------",
    "TOTAL                     152000",
    "TUNAI                     200000",
    "KEMBALI                     48000",
    "-----------------------------",
    "TERIMA KASIH",
    "SELAMAT BELANJA",
]

y = 40
for line in lines:
    d.text((40, y), line, fill="black", font=font_b if "TOTAL" in line or "INDOMARET" in line else font)
    y += 62

img.save("test-assets/struk-test.png")
print("saved", os.path.abspath("test-assets/struk-test.png"))
