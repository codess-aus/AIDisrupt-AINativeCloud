"""Lab 2: scope every tool and gate the irreversible (illustrative pattern, no SDK).

Each tool declares a risk level. Write tools need a human approval and carry a limit.
Model output that drives an action is validated against a JSON schema first.
Every decision is written to an audit log with the request's trace ID.
"""
import json
import uuid

from jsonschema import ValidationError, validate

AUDIT: list[dict] = []

TOOLS = {
    "get_order": {"risk": "read", "limit": None},
    "refund_order": {"risk": "write", "limit": 100.0},  # dollars, per call
}

# Structured output the model must produce before we act on it.
REFUND_SCHEMA = {
    "type": "object",
    "properties": {"order_id": {"type": "string", "pattern": "^A[0-9]{3}$"}, "amount": {"type": "number", "minimum": 0}},
    "required": ["order_id", "amount"],
    "additionalProperties": False,
}


def run_tool(name: str, args: dict, trace_id: str, approve) -> str:
    """Run a tool only if its schema, limit and approval rules all pass."""
    tool = TOOLS[name]
    decision = "allowed"
    try:
        if name == "refund_order":
            validate(args, REFUND_SCHEMA)
            if args["amount"] > tool["limit"]:
                decision = "blocked: over limit"
        if decision == "allowed" and tool["risk"] == "write" and not approve(name, args):
            decision = "blocked: not approved"
    except ValidationError as err:
        decision = f"blocked: invalid output ({err.message})"
    AUDIT.append({"trace_id": trace_id, "tool": name, "args": args, "decision": decision})
    return decision


if __name__ == "__main__":
    trace = uuid.uuid4().hex
    yes = lambda *_: True   # stands in for a human pressing Approve
    no = lambda *_: False
    print(run_tool("get_order", {"order_id": "A100"}, trace, no))                    # reads need no approval
    print(run_tool("refund_order", {"order_id": "A100", "amount": 40}, trace, yes))  # approved write
    print(run_tool("refund_order", {"order_id": "A100", "amount": 40}, trace, no))   # human said no
    print(run_tool("refund_order", {"order_id": "A100", "amount": 900}, trace, yes)) # over the limit
    print(run_tool("refund_order", {"order_id": "DROP TABLE", "amount": 5}, trace, yes))  # schema catches it
    print(json.dumps(AUDIT[-1], indent=2))
