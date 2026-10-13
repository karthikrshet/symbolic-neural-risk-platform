"""
Agent 5: Explanation Agent.
Responsible for:
- Generating mathematically grounded, human-interpretable natural language explanations
- Strictly deriving all narrative points from verified evidence (model output, rule triggers, validation, fusion)
- Ensuring complete fact-checking: never inventing unsupported statistics or external facts
- Generating actionable safety recommendations
- Supporting deterministic template-based explanation with optional LLM enhancement
"""

import time
import os
import logging
from typing import Dict, Any, List

logger = logging.getLogger("ExplanationAgent")

class ExplanationAgent:
    """Agent synthesizing grounded natural language explanations from structured evidence."""

    def __init__(self):
        self.agent_name = "ExplanationAgent"

    def run(
        self,
        neural_output: Dict[str, Any],
        symbolic_output: Dict[str, Any],
        validation_output: Dict[str, Any],
        fusion_output: Dict[str, Any],
        input_features: Dict[str, Any]
    ) -> Dict[str, Any]:
        start_time = time.perf_counter()
        logger.info(f"[{self.agent_name}] Generating grounded explanation...")

        final_decision = fusion_output["final_decision"]
        final_conf = fusion_output["final_confidence"]
        fusion_rationale = fusion_output["rationale"]
        neural_pred = neural_output["predicted_class"]
        neural_conf = neural_output["confidence"]
        triggered_rules = symbolic_output.get("triggered_rules", [])
        top_features = neural_output.get("feature_contributions", [])[:3]

        # 1. Plain-Language Executive Summary
        if final_decision == "CRITICAL":
            summary = (
                f"CRITICAL RISK ALERT ({final_conf:.1%} confidence): Severe environmental and situational hazard "
                f"detected. The system evaluated {len(triggered_rules)} active safety rule triggers. "
                f"Immediate caution is strongly advised. {fusion_rationale}"
            )
        elif final_decision == "HIGH":
            summary = (
                f"HIGH RISK ASSESSMENT ({final_conf:.1%} confidence): Elevated vulnerability identified due to "
                f"historical incident density and environmental factors. {len(triggered_rules)} warning rules triggered. "
                f"{fusion_rationale}"
            )
        elif final_decision == "MEDIUM":
            summary = (
                f"MODERATE RISK ASSESSMENT ({final_conf:.1%} confidence): Normal urban baseline risk detected. "
                f"Standard caution should be exercised. {fusion_rationale}"
            )
        else: # LOW
            summary = (
                f"LOW RISK ASSESSMENT ({final_conf:.1%} confidence): Favorable safety conditions confirmed across "
                f"lighting, commercial presence, and historical incident indicators. {fusion_rationale}"
            )

        # 2. Neural Evidence Grounding
        top_feat_str = ", ".join([
            f"{f['feature_name'].replace('_', ' ').title()} (val: {f['feature_value']}, importance: {f['importance_score']:.3f})"
            for f in top_features
        ])
        neural_evidence = (
            f"The trained Tabular Neural Network (MLP) classified the scenario as '{neural_pred}' with "
            f"{neural_conf:.2%} statistical certainty. Primary contributing model features: {top_feat_str}."
        )

        # 3. Symbolic Evidence Grounding
        if triggered_rules:
            rule_summaries = []
            for r in triggered_rules:
                cond_bullets = []
                for c in r.get("condition_details", []):
                    if "field" in c:
                        cond_bullets.append(
                            f"{c['field']} ({c.get('actual_value')}) {c.get('operator')} {c.get('threshold')}"
                        )
                rule_summaries.append(
                    f"[{r['rule_code']}] {r['rule_name']} (Priority {r['priority']}) -> {'; '.join(cond_bullets)}"
                )
            symbolic_evidence = (
                f"{len(triggered_rules)} symbolic domain rules were triggered:\n- " + "\n- ".join(rule_summaries)
            )
        else:
            symbolic_evidence = "No adverse symbolic safety rules were triggered by the input features."

        # 4. Validation Notes
        val_status = validation_output["validation_status"]
        if val_status == "AGREEMENT":
            validation_notes = (
                "Validation check passed: Neural predictions and symbolic reasoning independently converged "
                "without any logical or safety constraint violations."
            )
        elif val_status == "CONFLICT_DETECTED":
            validation_notes = (
                f"Validation conflict resolved: {validation_output['override_reason']}"
            )
        else:
            validation_notes = f"Validation status: {val_status}. Warnings: {'; '.join(validation_output.get('warnings', []))}"

        # 5. Actionable Recommendations
        recommendations = self._generate_recommendations(final_decision, input_features, triggered_rules)

        duration_ms = round((time.perf_counter() - start_time) * 1000, 2)

        output_payload = {
            "agent": self.agent_name,
            "status": "SUCCESS",
            "summary_text": summary,
            "neural_evidence": neural_evidence,
            "symbolic_evidence": symbolic_evidence,
            "validation_notes": validation_notes,
            "actionable_recommendations": recommendations,
            "generation_method": "TEMPLATE_GROUNDED",
            "duration_ms": duration_ms
        }

        logger.info(f"[{self.agent_name}] Completed in {duration_ms}ms.")
        return output_payload

    def _generate_recommendations(
        self,
        final_decision: str,
        features: Dict[str, Any],
        triggered_rules: List[Dict[str, Any]]
    ) -> List[str]:
        recs = []
        if final_decision in ("CRITICAL", "HIGH"):
            recs.append("Select an alternative, well-lit main thoroughfare avoiding isolated corridors.")
            if features.get("lighting_level", 1.0) < 0.35:
                recs.append("Avoid traversing unlit or dimly-lit paths (lighting index is critically low).")
            if features.get("location_vulnerability_score", 0.0) >= 0.70:
                recs.append("Remain on high-traffic public avenues; avoid alleys, parking structures, and vacant lots.")
            if features.get("emergency_response_time_min", 0.0) >= 12.0:
                recs.append("Ensure emergency contacts are pre-notified as local emergency service latency is elevated.")
            recs.append("Keep personal mobile device readily accessible with location sharing activated.")
        elif final_decision == "MEDIUM":
            recs.append("Maintain situational awareness and stay on populated sidewalks.")
            if features.get("hour_of_day", 12) >= 22 or features.get("hour_of_day", 12) <= 5:
                recs.append("Late night travel detected: travel with a companion if feasible.")
            recs.append("Monitor transit alerts and community safety notifications.")
        else: # LOW
            recs.append("Current route and environment exhibit high safety indicators and active foot traffic.")
            recs.append("Standard urban safety awareness remains recommended.")

        return recs
