"""Export observations separately from the evaluator's answer key."""

from incidentforge.models import IncidentBundle, JsonDict


def agent_evidence(bundle: IncidentBundle) -> JsonDict:
    """Allow-list fields so new evaluator annotations remain private by default."""
    return {
        "schema_version": "incidentforge.evidence.v1",
        "incident_id": bundle.incident_id,
        "started_at": bundle.started_at,
        "service": bundle.scenario.service,
        "severity": bundle.scenario.severity,
        "impact": bundle.scenario.impact,
        "logs": [
            {
                k: row[k]
                for k in ("timestamp", "level", "service", "message", "trace_id")
                if k in row
            }
            for row in bundle.logs
            if "query_hint" not in row
        ],
        "metrics": [
            {k: row[k] for k in ("timestamp", "service", "metric", "value", "unit")}
            for row in bundle.metrics
        ],
        "traces": [
            {
                k: row[k]
                for k in (
                    "timestamp",
                    "service",
                    "operation",
                    "duration_ms",
                    "status",
                    "trace_id",
                    "span_id",
                    "parent_span_id",
                )
            }
            for row in bundle.traces
        ],
    }
