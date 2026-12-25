from typing import Dict, List, Any, Optional
from datetime import datetime
from pydantic import BaseModel


class PricingTier(BaseModel):
    provider: str
    model: str
    effective_date: str
    input_price_per_m: float  # Price per 1,000,000 tokens in USD
    output_price_per_m: float
    cached_input_price_per_m: float = 0.0
    embedding_price_per_m: float = 0.0
    currency: str = "USD"
    pricing_version: str = "2026-10-v1"
    is_local_zero_cost: bool = True
    infrastructure_allocation_rate_hourly: float = 0.0


# Configurable Pricing Catalog
DEFAULT_PRICING_CATALOG: Dict[str, PricingTier] = {
    "local-deterministic": PricingTier(
        provider="Local/Self-Hosted",
        model="decisionos-reasoner-v1",
        effective_date="2026-10-01",
        input_price_per_m=0.0,
        output_price_per_m=0.0,
        cached_input_price_per_m=0.0,
        embedding_price_per_m=0.0,
        currency="USD",
        pricing_version="v1.0-local",
        is_local_zero_cost=True,
        infrastructure_allocation_rate_hourly=0.02
    ),
    "ollama/llama3.2-3b": PricingTier(
        provider="Ollama (Local Inference)",
        model="llama3.2:3b",
        effective_date="2026-10-01",
        input_price_per_m=0.0,
        output_price_per_m=0.0,
        cached_input_price_per_m=0.0,
        embedding_price_per_m=0.0,
        currency="USD",
        pricing_version="v1.0-ollama",
        is_local_zero_cost=True,
        infrastructure_allocation_rate_hourly=0.05
    ),
    "gpt-4o-mini": PricingTier(
        provider="OpenAI",
        model="gpt-4o-mini-2024-07-18",
        effective_date="2026-07-18",
        input_price_per_m=0.15,
        output_price_per_m=0.60,
        cached_input_price_per_m=0.075,
        embedding_price_per_m=0.02,
        currency="USD",
        pricing_version="2024-07-v1",
        is_local_zero_cost=False
    ),
    "claude-3-5-sonnet": PricingTier(
        provider="Anthropic",
        model="claude-3-5-sonnet-20241022",
        effective_date="2026-10-22",
        input_price_per_m=3.00,
        output_price_per_m=15.00,
        cached_input_price_per_m=0.30,
        embedding_price_per_m=0.0,
        currency="USD",
        pricing_version="2024-10-v2",
        is_local_zero_cost=False
    ),
    "gemini-1.5-flash": PricingTier(
        provider="Google Cloud Vertex",
        model="gemini-1.5-flash",
        effective_date="2026-09-01",
        input_price_per_m=0.075,
        output_price_per_m=0.30,
        cached_input_price_per_m=0.01875,
        embedding_price_per_m=0.01,
        currency="USD",
        pricing_version="2024-09-v1",
        is_local_zero_cost=False
    )
}


class CostAccountingService:
    """
    Configurable AI cost accounting service.
    Calculates costs per token category, tracks infrastructure allocation,
    and supports comparative pricing across local and hosted model tiers.
    """

    def __init__(self, catalog: Optional[Dict[str, PricingTier]] = None, token_tracker: Optional[Any] = None):
        self.catalog = catalog or DEFAULT_PRICING_CATALOG
        self.token_tracker = token_tracker

    def get_comparative_cost_analysis(self) -> Dict[str, Any]:
        """Calculates comparative cost across model tiers using current tracked usage."""
        if self.token_tracker:
            summary = self.token_tracker.get_usage_summary()
            tot_in = summary.get("total_input_tokens", 0)
            tot_out = summary.get("total_output_tokens", 0)
        else:
            tot_in, tot_out = 0, 0
        sim = self.simulate_cross_model_costs(tot_in, tot_out)
        return {
            "comparative_simulation": sim,
            "total_input_tokens": tot_in,
            "total_output_tokens": tot_out
        }

    def get_pricing_tier(self, model_key: str) -> PricingTier:
        return self.catalog.get(model_key, self.catalog["local-deterministic"])

    def calculate_call_cost(
        self,
        model_key: str,
        input_tokens: int,
        output_tokens: int,
        cached_tokens: int = 0,
        embedding_tokens: int = 0
    ) -> Dict[str, Any]:
        tier = self.get_pricing_tier(model_key)
        
        in_cost = (input_tokens / 1_000_000.0) * tier.input_price_per_m
        out_cost = (output_tokens / 1_000_000.0) * tier.output_price_per_m
        cached_cost = (cached_tokens / 1_000_000.0) * tier.cached_input_price_per_m
        emb_cost = (embedding_tokens / 1_000_000.0) * tier.embedding_price_per_m
        total = round(in_cost + out_cost + cached_cost + emb_cost, 6)

        status = "provider_reported" if tier.is_local_zero_cost else "calculated"

        return {
            "model_key": model_key,
            "provider": tier.provider,
            "pricing_version": tier.pricing_version,
            "input_cost": round(in_cost, 6),
            "output_cost": round(out_cost, 6),
            "cached_input_cost": round(cached_cost, 6),
            "embedding_cost": round(emb_cost, 6),
            "total_model_cost": total,
            "cost_status": status,
            "is_local_zero_cost": tier.is_local_zero_cost
        }

    def simulate_cross_model_costs(self, total_input_tokens: int, total_output_tokens: int) -> List[Dict[str, Any]]:
        """
        Simulates what the recorded workload would cost across different hosted model tiers
        compared to the local-first implementation.
        """
        results = []
        for key, tier in self.catalog.items():
            cost_info = self.calculate_call_cost(key, total_input_tokens, total_output_tokens)
            results.append({
                "model_key": key,
                "provider": tier.provider,
                "model_name": tier.model,
                "total_cost_usd": cost_info["total_model_cost"],
                "is_local": tier.is_local_zero_cost,
                "pricing_version": tier.pricing_version
            })
        return results
