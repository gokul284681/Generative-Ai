import pytest
from app.services.rag.chunker import chunk_text

def test_chunk_text_empty():
    assert chunk_text("") == []
    assert chunk_text("   ") == []

def test_chunk_text_normal():
    sample = "Paragraph one with several words for testing.\n\nParagraph two continues with additional detail on operations."
    chunks = chunk_text(sample, chunk_size=10, chunk_overlap=2)
    assert len(chunks) >= 1
    assert "Paragraph one" in chunks[0]["content"]
    assert chunks[0]["token_count"] > 0
    assert chunks[0]["page_number"] == 1

def test_chunk_text_headings():
    sample = "# SECTION HEADER\n\nContent under section header discussing enterprise SLAs and performance."
    chunks = chunk_text(sample, chunk_size=50)
    assert len(chunks) == 1
    assert chunks[0]["section_heading"] == "SECTION HEADER"
