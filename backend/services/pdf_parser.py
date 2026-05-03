import io
import re
from typing import Optional

try:
    import PyPDF2
    HAS_PYPDF2 = True
except ImportError:
    HAS_PYPDF2 = False

try:
    import pdfplumber
    HAS_PDFPLUMBER = True
except ImportError:
    HAS_PDFPLUMBER = False


def extract_text_from_pdf(pdf_content: bytes) -> str:
    """
    Extract text from a PDF file using available libraries.
    Tries pdfplumber first for better accuracy, falls back to PyPDF2.
    """
    text = ""

    if HAS_PDFPLUMBER:
        try:
            with pdfplumber.open(io.BytesIO(pdf_content)) as pdf:
                pages_text = []
                for page in pdf.pages:
                    page_text = page.extract_text()
                    if page_text:
                        pages_text.append(page_text)
                text = "\n".join(pages_text)
        except Exception:
            pass

    if not text and HAS_PYPDF2:
        try:
            reader = PyPDF2.PdfReader(io.BytesIO(pdf_content))
            pages_text = []
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    pages_text.append(page_text)
            text = "\n".join(pages_text)
        except Exception:
            pass

    # Clean up text
    if text:
        # Remove excessive whitespace
        text = re.sub(r'\n{3,}', '\n\n', text)
        text = re.sub(r' {2,}', ' ', text)
        text = text.strip()

    return text


def extract_candidate_name_from_text(text: str) -> Optional[str]:
    """
    Simple heuristic to extract candidate name from resume text.
    Usually the name appears near the top of the document.
    """
    lines = text.split('\n')[:10]  # Check first 10 lines

    for line in lines:
        line = line.strip()
        # Skip empty lines, lines with common header words
        if not line or len(line) < 3:
            continue
        if any(word in line.lower() for word in ['resume', 'cv', 'curriculum', 'email', 'phone', 'address', '@']):
            continue
        # Check if it looks like a name (2-4 words, mostly alpha)
        words = line.split()
        if 2 <= len(words) <= 4 and all(w.replace('-', '').isalpha() for w in words):
            return line

    return None
