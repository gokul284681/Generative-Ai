import re
from typing import List, Dict, Any
from app.core.config import settings

def chunk_text(
    text: str,
    chunk_size: int = settings.CHUNK_SIZE,
    chunk_overlap: int = settings.CHUNK_OVERLAP,
    default_page: int = 1
) -> List[Dict[str, Any]]:
    """
    Chunks document text into semantic chunks while tracking section headings,
    page offsets, and token counts.
    """
    if not text or not text.strip():
        return []

    # Identify page markers if present (e.g., "--- Page 2 ---" or "\x0c")
    pages = re.split(r"(?:---+\s*Page\s*(\d+)\s*---+|\x0c)", text)
    
    chunks = []
    chunk_idx = 0
    current_page = default_page
    
    # Process text paragraphs
    paragraphs = text.split("\n\n")
    current_chunk = []
    current_len = 0
    current_heading = "General"

    for para in paragraphs:
        para_clean = para.strip()
        if not para_clean:
            continue

        # Check for heading
        if len(para_clean) < 80 and (para_clean.isupper() or para_clean.startswith("#") or para_clean.endswith(":")):
            current_heading = para_clean.lstrip("#").strip()

        words = para_clean.split()
        para_word_count = len(words)

        if current_len + para_word_count > chunk_size and current_chunk:
            # Finalize current chunk
            chunk_content = " ".join(current_chunk)
            chunks.append({
                "chunk_index": chunk_idx,
                "content": chunk_content,
                "page_number": current_page,
                "section_heading": current_heading,
                "token_count": int(len(chunk_content.split()) * 1.25)
            })
            chunk_idx += 1
            
            # Apply overlap: keep last N words
            overlap_words = current_chunk[-chunk_overlap:] if len(current_chunk) > chunk_overlap else []
            current_chunk = overlap_words + words
            current_len = len(current_chunk)
        else:
            current_chunk.extend(words)
            current_len += para_word_count

    if current_chunk:
        chunk_content = " ".join(current_chunk)
        chunks.append({
            "chunk_index": chunk_idx,
            "content": chunk_content,
            "page_number": current_page,
            "section_heading": current_heading,
            "token_count": int(len(chunk_content.split()) * 1.25)
        })

    return chunks
