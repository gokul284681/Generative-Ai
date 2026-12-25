from typing import Dict, Any

# Current pricing table per 1 Million tokens (USD)
PRICING_TABLE = {
    "fieldops-agent-v1": {
        "provider": "FieldOps Local Deterministic Engine",
        "input_price_per_m": 0.0,
        "output_price_per_m": 0.0,
        "cached_price_per_m": 0.0,
        "embedding_price_per_m": 0.0,
    },
    "gpt-4o": {
        "provider": "OpenAI",
        "input_price_per_m": 2.50,
        "output_price_per_m": 10.00,
        "cached_price_per_m": 1.25,
        "embedding_price_per_m": 0.02,
    },
    "gpt-4o-mini": {
        "provider": "OpenAI",
        "input_price_per_m": 0.15,
        "output_price_per_m": 0.60,
        "cached_price_per_m": 0.075,
        "embedding_price_per_m": 0.02,
    },
    "claude-3-5-sonnet": {
        "provider": "Anthropic",
        "input_price_per_m": 3.00,
        "output_price_per_m": 15.00,
        "cached_price_per_m": 0.30,
        "embedding_price_per_m": 0.10,
    },
    "gemini-1.5-pro": {
        "provider": "Google",
        "input_price_per_m": 1.25,
        "output_price_per_m": 5.00,
        "cached_price_per_m": 0.3125,
        "embedding_price_per_m": 0.025,
    },
    "llama-3-70b": {
        "provider": "Meta / Ollama",
        "input_price_per_m": 0.65,
        "output_price_per_m": 0.85,
        "cached_price_per_m": 0.20,
        "embedding_price_per_m": 0.05,
    }
}

def calculate_model_cost(
    model_name: str,
    input_tokens: int,
    output_tokens: int,
    cached_tokens: int = 0,
    embedding_tokens: int = 0
) -> Dict[str, float]:
    pricing = PRICING_TABLE.get(model_name.lower(), PRICING_TABLE["gpt-4o-mini"])
    
    input_cost = (input_tokens / 1_000_000.0) * pricing["input_price_per_m"]
    output_cost = (output_tokens / 1_000_000.0) * pricing["output_price_per_m"]
    cached_cost = (cached_tokens / 1_000_000.0) * pricing["cached_price_per_m"]
    embedding_cost = (embedding_tokens / 1_000_000.0) * pricing["embedding_price_per_m"]
    
    total_cost = input_cost + output_cost + cached_cost + embedding_cost
    
    return {
        "input_cost": round(input_cost, 6),
        "output_cost": round(output_cost, 6),
        "cached_cost": round(cached_cost, 6),
        "embedding_cost": round(embedding_cost, 6),
        "total_cost": round(total_cost, 6)
    }
