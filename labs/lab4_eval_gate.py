"""Lab 4: you can't assert an exact string from a model, but you can score it.

This offline gate uses a simple keyword-coverage score so it runs anywhere.
In the full workshop, swap `score` for azure-ai-evaluation evaluators such as
GroundednessEvaluator and RelevanceEvaluator (they need a judge model deployment).
Exit code 1 fails the pull request check.
"""
import json
import sys
from pathlib import Path

THRESHOLD = 0.8   # quality bar for every answer
BASELINE = 0.85   # mean score on main; fail if we regress more than the tolerance
TOLERANCE = 0.05


def score(answer: str, must_contain: list[str]) -> float:
    """Fraction of required facts present in the answer (a stand-in for groundedness)."""
    hits = sum(1 for fact in must_contain if fact.lower() in answer.lower())
    return hits / len(must_contain)


def main(path: str) -> int:
    rows = [json.loads(line) for line in Path(path).read_text().splitlines() if line.strip()]
    scores = [score(r["answer"], r["must_contain"]) for r in rows]
    mean = sum(scores) / len(scores)
    for r, s in zip(rows, scores):
        print(f"{'PASS' if s >= THRESHOLD else 'FAIL'} {s:.2f}  {r['question']}")
    print(f"mean={mean:.2f} baseline={BASELINE:.2f}")
    if mean < BASELINE - TOLERANCE or min(scores) < THRESHOLD:
        print("Gate: FAILED")
        return 1
    print("Gate: passed")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).with_name("golden.jsonl"))))
