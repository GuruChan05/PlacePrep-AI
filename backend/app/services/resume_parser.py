from pypdf import PdfReader
from io import BytesIO


def extract_resume_text(pdf_file: bytes) -> str:
    """
    Extract text from an uploaded PDF resume.
    """

    reader = PdfReader(BytesIO(pdf_file))

    if reader.is_encrypted:
        raise ValueError("Password-protected PDFs are not supported.")

    extracted_text = []

    for page in reader.pages:
        text = page.extract_text()

        if text:
            extracted_text.append(text)

    resume_text = "\n".join(extracted_text).strip()

    if not resume_text:
        raise ValueError(
            "No readable text found. This PDF may be scanned."
        )

    return resume_text
