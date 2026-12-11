"""Build the private site's file previews from the course workspace."""

from hashlib import sha256
from io import BytesIO
from pathlib import Path
from shutil import copyfile
from tempfile import gettempdir
import json

from PIL import Image, ImageOps
from openpyxl import load_workbook
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from reportlab import rl_config
import pypdfium2 as pdf


project = Path(__file__).resolve().parent
workspace = project.parent.parent
dist = project / "dist"
assets = dist / "materials"
previews = Path(gettempdir()) / "codex-autocontrol-20261221"
assets.mkdir(exist_ok=True)
rl_config.useA85 = False

pdf_limit = 5 * 1024**2
office = {".doc", ".docx", ".ppt", ".pptx"}
photos = {".jpg", ".jpeg", ".png", ".dng"}
allowed = {".pdf", ".md", ".xlsx"} | office | photos


def relative_url(path):
    return path.relative_to(dist).as_posix()


def compressed_pdf(source, destination):
    document = pdf.PdfDocument(source)
    output = canvas.Canvas(str(destination), pageCompression=1)
    output.setTitle(source.stem)
    long_document = len(document) >= 100
    max_edge = 1170 if long_document else 1400
    quality = 45 if long_document else 60
    for page in document:
        width, height = page.get_size()
        bitmap = page.render(scale=min(2, max_edge / max(width, height)))
        image = bitmap.to_pil().convert("L" if long_document else "RGB")
        encoded = BytesIO()
        image.save(encoded, "JPEG", quality=quality, optimize=True)
        encoded.seek(0)
        output.setPageSize((width, height))
        output.drawImage(ImageReader(encoded), 0, 0, width, height)
        output.showPage()
        bitmap.close()
        page.close()
    output.save()
    document.close()


def jpeg_preview(source, target):
    with Image.open(source) as original:
        image = ImageOps.exif_transpose(original).convert("RGB")
        image.thumbnail((2000, 2000))
        image.save(target, quality=86, optimize=True)


def make_entry(source):
    rel = source.relative_to(workspace)
    key = sha256(rel.as_posix().encode()).hexdigest()[:16]
    ext = source.suffix.lower()
    entry = {
        "name": source.name,
        "path": rel.as_posix(),
        "group": rel.parts[0] if len(rel.parts) > 1 else "教材与课程总览",
        "extension": ext.removeprefix(".").upper(),
    }
    if ext == ".pdf":
        target = assets / f"{key}.pdf"
        if source.stat().st_size > pdf_limit:
            compressed_pdf(source, target)
            entry["optimized"] = True
        else:
            copyfile(source, target)
        entry.update(kind="pdf", url=relative_url(target))
    elif ext in office:
        original = assets / f"{key}{ext}"
        copyfile(source, original)
        pdf_path = previews / "office-previews" / (source.name + ".pdf")
        if pdf_path.exists():
            target = assets / f"{key}-preview.pdf"
            if pdf_path.stat().st_size > pdf_limit:
                compressed_pdf(pdf_path, target)
            else:
                copyfile(pdf_path, target)
            entry.update(kind="pdf", url=relative_url(target), original=relative_url(original))
        else:
            entry.update(kind="download", url=relative_url(original))
    elif ext in photos:
        if ext == ".png":
            target = assets / f"{key}.png"
            copyfile(source, target)
        else:
            target = assets / f"{key}.jpg"
            jpeg_preview(previews / f"{source.stem}_0.jpg" if ext == ".dng" else source, target)
            entry["optimized"] = True
        entry.update(kind="image", url=relative_url(target))
    elif ext == ".md":
        text = source.read_text(encoding="utf-8-sig")
        lines = [line for line in text.splitlines() if not line.lstrip().startswith("![")]
        entry.update(kind="text", text="\n".join(lines))
    else:
        target = assets / f"{key}{ext}"
        copyfile(source, target)
        book = load_workbook(source, read_only=True, data_only=True)
        lines = []
        for sheet in book:
            lines.append(sheet.title)
            for row in sheet.iter_rows(values_only=True):
                if any(cell is not None for cell in row):
                    lines.append("  |  ".join("" if value is None else str(value) for value in row))
        book.close()
        entry.update(kind="text", text="\n".join(lines), original=relative_url(target))
    return entry


def course_files():
    for folder in sorted(workspace.iterdir()):
        if folder.name in {"sites", "AGENTS.md"} or folder.name.startswith("."):
            continue
        candidates = folder.rglob("*") if folder.is_dir() else [folder]
        for source in sorted(candidates):
            if source.is_file() and not source.name.startswith("~$") and source.suffix.lower() in allowed:
                yield source


entries = []
for source in course_files():
    entries.append(make_entry(source))
    print(entries[-1]["path"], flush=True)
(dist / "resource-index.js").write_text(
    "export const resources = " + json.dumps(entries, ensure_ascii=False, indent=2) + ";\n",
    encoding="utf-8",
)
