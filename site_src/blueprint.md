---
title: Give every responsibility a home
chapter: 9
description: A useful architecture explains who owns each decision, not just which products connect to which boxes.
hero: img/slides/8-blueprint.webp
alt: Original blueprint slide connecting applications, safety, models, tools and data.
art_note: The supplied diagram includes cloud services. This story applies the responsibilities without provisioning them.
---

An architecture diagram can look impressively complete while leaving the important questions unanswered. Who checks ownership? Who validates a proposed tool call? Who decides the fallback? Which evidence explains a response?

For our assistant, those questions need concrete homes. The order service enforces access. The tool boundary validates arguments. The request handler owns the timeout. The response formatter distinguishes verified facts from missing information.

The model helps interpret and explain. It doesn't become a convenient place to put every responsibility we haven't assigned elsewhere.

Copilot can help map that structure in an unfamiliar repository. Ask it to follow one request, identify the relevant functions and separate observed behaviour from guesses. Then inspect the references. A diagram backed by code is more useful than a diagram backed by enthusiasm.

> If every responsibility lives in the prompt, too much of your architecture lives in hope.

This doesn't mean building five new services. A small application can put these responsibilities in ordinary functions or modules. The goal is clarity, not ceremony. We want to know where a rule is enforced and where its evidence comes from.

## Code in context

Separate lookup, authorisation and presentation so each can be tested independently.

```python
def authorise(record, customer):
    if record["owner"] != customer:
        raise PermissionError("Not your order")

def present(record):
    return f'Order {record["id"]}: {record["status"]}'

record = {"id": "A100", "owner": "C7", "status": "shipped"}
authorise(record, "C7")
assert present(record) == "Order A100: shipped"
print(present(record))
```

## Try the idea

Describe the function that should run before `present`. Ask Copilot to identify a call site that bypasses it. If the check can be skipped, consider enforcing it inside the service boundary rather than relying on every caller to remember.

## Read further

[Managing context for Copilot](https://docs.github.com/en/copilot/concepts/prompting-and-context/context-management)

