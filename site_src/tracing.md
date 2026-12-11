---
title: Leave an evidence trail
chapter: 20
description: Useful observability explains the journey of a request without becoming a second copy of the customer database.
hero: img/slides/16-tracing.webp
alt: Original tracing slide showing model and tool spans linked through one request.
art_note: The original slide includes an Azure exporter. Here we record a local, dependency-free event instead.
---

Evaluations tell us how a version behaves on the cases we chose. Tracing helps us investigate what happened on a particular request.

For our assistant, we want to connect the incoming question, the order lookup and the final response. We don't want to reconstruct the story from unrelated log lines and a hopeful comparison of timestamps.

Useful context includes a request identifier, the operation, duration, outcome and relevant software version. Sensitive content is a different decision. Customer messages, access tokens and private order details don't belong in telemetry simply because they were convenient to record.

Copilot can help find missing instrumentation, but ask it to propose the fields before adding them. “Log everything” is not an observability strategy. It's often the beginning of a data-governance problem.

> We want an evidence trail, not a second ungoverned copy of the database.

In larger systems, OpenTelemetry supplies common tracing conventions and propagation. We don't need that dependency to practise the first decision: what information would actually help us diagnose a failure?

## Code in context

```python
import json

event = {
    "request_id": "demo-001",
    "operation": "order_status",
    "outcome": "timeout",
    "duration_ms": 240,
    "version": "candidate",
}
assert "customer_message" not in event
print(json.dumps(event, sort_keys=True))
```

## Try the idea

Ask Copilot to trace one request through a small application and identify where a shared request identifier is lost. Before adding logging, decide which fields are safe, who can access them and how long they should remain.

## Read further

[Copilot context management](https://docs.github.com/en/copilot/concepts/prompting-and-context/context-management)

