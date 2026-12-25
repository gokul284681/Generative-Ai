import pytest
from pathlib import Path
from backend.services.data_intelligence import DataIntelligenceService

def test_file_validation_unsupported_ext(tmp_path):
    bad_file = tmp_path / "malicious.exe"
    bad_file.write_text("dummy binary content")
    valid, msg, checksum, size = DataIntelligenceService.validate_file(bad_file)
    assert not valid
    assert "Unsupported file extension" in msg

def test_file_validation_valid_txt(tmp_path):
    good_file = tmp_path / "valid_doc.txt"
    good_file.write_text("FieldOps clean test invoice document content.")
    valid, msg, checksum, size = DataIntelligenceService.validate_file(good_file)
    assert valid
    assert len(checksum) == 64
    assert size > 0

def test_chunking_and_embedding_dimensions():
    sample_text = "This is a test invoice document for FieldOps. " * 30
    pages = [{"page_number": 1, "text": sample_text}]
    chunks = DataIntelligenceService.chunk_document(sample_text, pages, chunk_size_tokens=20, overlap_tokens=5)
    
    assert len(chunks) > 1
    for c in chunks:
        assert len(c["embedding"]) == 384
        assert c["token_count"] <= 25

def test_hybrid_search_rrf_scoring():
    chunks = [
        {"chunk_index": 0, "page_number": 1, "content": "Apex Industrial Services commercial invoice total $14,250", "embedding": DataIntelligenceService._generate_embedding("Apex Industrial Services commercial invoice")},
        {"chunk_index": 1, "page_number": 1, "content": "Field service work order completed by Sarah Connor", "embedding": DataIntelligenceService._generate_embedding("Field service work order completed Sarah Connor")},
        {"chunk_index": 2, "page_number": 1, "content": "Environmental OSHA compliance certificate safety audit", "embedding": DataIntelligenceService._generate_embedding("Environmental OSHA compliance certificate safety audit")}
    ]

    results = DataIntelligenceService.hybrid_search("Find commercial invoice for Apex Industrial", chunks, top_k=2)
    assert len(results) == 2
    # First result should be chunk 0
    assert results[0]["chunk_index"] == 0
    assert results[0]["rrf_score"] > results[1]["rrf_score"]
    assert "rrf_score" in results[0]
    assert "vector_similarity" in results[0]
