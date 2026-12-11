#!/usr/bin/env bash
# Runs every offline lab exactly as a learner would. Usage: bash tests/run_labs.sh [python]
set -euo pipefail
PY="${1:-python}"
cd "$(dirname "$0")/.."
$PY labs/lab1_mcp_server.py | grep -q "A102 -> delayed"
$PY labs/lab2_scoped_tools.py | grep -q "blocked: not approved"
$PY labs/lab3_retry_fallback.py | grep -q "Assistant is busy"
$PY labs/lab4_eval_gate.py labs/golden.jsonl | grep -q "Gate: passed"
# A regressed answer must fail the gate (exit code 1).
if $PY labs/lab4_eval_gate.py labs/golden_regressed.jsonl; then echo "regression not caught"; exit 1; fi
$PY labs/lab5_tracing.py | grep -q "slowest hop: tool order_status"
echo "All labs passed"
