from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = Path(__file__).resolve().parent.parent / "tests" / "fixtures"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def load_font(size: int, bold: bool = False):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def render_doc(filename: str, title: str, subtitle: str, lines: list[str]):
    width, height = 1200, 820
    img = Image.new("RGB", (width, height), "white")
    draw = ImageDraw.Draw(img)

    # Border
    draw.rectangle([28, 28, width - 28, height - 28], outline="#1f2937", width=4)
    draw.rectangle([40, 40, width - 40, height - 40], outline="#9ca3af", width=2)

    title_font = load_font(34, bold=True)
    sub_font = load_font(22, bold=True)
    body_font = load_font(24, bold=False)
    wm_font = load_font(26, bold=True)

    # Watermark banner (top & bottom) so fixtures cannot be mistaken for real licenses
    draw.rectangle([42, 42, width - 42, 92], fill="#fef3c7")
    draw.text((310, 52), "SAMPLE / TEST FIXTURE - NOT A REAL LICENSE", fill="#b45309", font=wm_font)

    draw.text((80, 128), title, fill="#111827", font=title_font)
    draw.text((80, 178), subtitle, fill="#374151", font=sub_font)
    draw.line([(80, 218), (width - 80, 218)], fill="#1f2937", width=2)

    y = 258
    for line in lines:
        draw.text((80, y), line, fill="#111827", font=body_font)
        y += 54

    draw.rectangle([42, height - 92, width - 42, height - 42], fill="#fef3c7")
    draw.text((310, height - 82), "SAMPLE / TEST FIXTURE - NOT A REAL LICENSE", fill="#b45309", font=wm_font)

    out_path = OUT_DIR / filename
    img.save(out_path)
    print(f"Generated {out_path}")


if __name__ == "__main__":
    render_doc(
        "sample-form-20.png",
        "FORM 20",
        "Licence to sell, stock or exhibit or offer for sale drugs (Retail)",
        [
            "Licensing Authority: UPFSDA Test Circle, Lucknow",
            "Pharmacy Name: SHARMA TEST MEDICAL STORE",
            "License Number: UP-LKO-2026-99001",
            "Licensee Name: R K SHARMA",
            "Premises Address: Sector C, Aliganj, Lucknow, UP 226024",
            "Appointed Pharmacist: AMIT KUMAR VERMA",
            "Pharmacist Reg No: UPPC-77881",
            "Valid Till: 31 Dec 2030",
        ],
    )
    render_doc(
        "sample-form-21.png",
        "FORM 21",
        "Licence to sell, stock or exhibit Schedule C and C(1) drugs (Retail)",
        [
            "Licensing Authority: UPFSDA Test Circle, Lucknow",
            "Pharmacy Name: SHARMA TEST MEDICAL STORE",
            "License Number: UP-LKO-2026-99001",
            "Licensee Name: R K SHARMA",
            "Premises Address: Sector C, Aliganj, Lucknow, UP 226024",
            "Appointed Pharmacist: AMIT KUMAR VERMA",
            "Pharmacist Reg No: UPPC-77881",
            "Valid Till: 31 Dec 2030",
        ],
    )
    render_doc(
        "sample-pharmacist-cert.png",
        "UTTAR PRADESH PHARMACY COUNCIL",
        "Certificate of Registration (Synthetic Test Sample)",
        [
            "Name of Pharmacist: AMIT KUMAR VERMA",
            "Qualification: B.Pharm",
            "Pharmacist Reg No: UPPC-77881",
            "Council: UP Pharmacy Council",
            "Date of Registration: 15 Jan 2022",
            "Valid Till: 31 Dec 2030",
        ],
    )
