from pathlib import Path

from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public" / "share" / "carrossel" / "impacto-direto"
OUTPUT = ROOT / "output" / "pdf" / "ia-muito-alem-do-chat-sarampo-2026.pdf"


def main() -> None:
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    document = canvas.Canvas(str(OUTPUT), pagesize=(720, 720), pageCompression=1)
    document.setTitle("IA muito além do chat - Sarampo 2026")
    document.setAuthor("Guilherme Silveira")
    document.setSubject("IA como investigação, modelagem e criação na educação")

    for frame in range(1, 8):
        image = ImageReader(str(SOURCE / f"{frame:02}.png"))
        document.drawImage(image, 0, 0, width=720, height=720, preserveAspectRatio=True)
        document.showPage()

    document.save()


if __name__ == "__main__":
    main()
