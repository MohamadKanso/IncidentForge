import json
from pathlib import Path

from incidentforge.evidence import agent_evidence
from incidentforge.generator import generate_bundle, write_bundle
from incidentforge.scenarios import list_scenarios


def test_only_observations_in_agent_file(tmp_path):
    for index, scenario in enumerate(list_scenarios()):
        bundle = generate_bundle(scenario, seed=8 + index)
        write_bundle(bundle, tmp_path)
        packet = agent_evidence(bundle)
        assert json.loads((tmp_path / "agent_evidence.json").read_text()) == packet
        demo = Path(__file__).parents[1] / "docs" / "data" / f"{bundle.incident_id}.json"
        assert json.loads(demo.read_text()) == packet
        encoded = json.dumps(packet)
        for secret in [
            scenario.title,
            scenario.slug,
            scenario.root_cause,
            "why_not_root_cause",
            "expected_evidence",
            "query_hint",
        ]:
            assert secret not in encoded
        for decoy in scenario.red_herrings:
            assert decoy.clue in encoded and decoy.reason not in encoded
        assert packet["metrics"] and packet["traces"] and packet["logs"]


def test_normal_signals_remain_normal():
    bounds = {"stable_broker_cpu": 42, "db_cpu_normal": 55, "worker_capacity_ok": 100}
    seen = set()
    for scenario in list_scenarios():
        for row in generate_bundle(scenario).metrics:
            name = row["metric"]
            if name in bounds:
                seen.add(name)
                assert row["value"] < bounds[name]
    assert seen == set(bounds)
