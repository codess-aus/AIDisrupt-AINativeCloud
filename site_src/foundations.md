---
title: Five pieces, one system
chapter: 3
description: Models, agents, tools, grounding and evidence work together. None should carry the whole product alone.
hero: img/slides/2-ainativecloud.webp
alt: Original overview slide describing models, agents, protocols, data and evaluation.
---

Before we write more code, let's give the architecture a vocabulary.

The **model** interprets and generates. The **agent loop** chooses a next step. **Tools** connect that loop to useful capabilities. **Grounding data** supplies the facts. **Evaluations and traces** help us judge behaviour and investigate what happened.

For our assistant, those pieces form a conversation. The customer asks about an order. The model recognises the intent. The application allows a read-only lookup. A tool retrieves the current shipping record. The answer explains that record without inventing a delivery promise.

Notice what hasn't disappeared: ordinary software engineering. A permission check should still be tested as a permission check. A total should still be calculated exactly. We add behavioural evaluations where an answer can vary; we don't replace everything with a score.

> Same question, different wording, still the same obligation.

Copilot is useful on both sides of that boundary. It can help us write the conventional tests and propose cases for evaluating a generated response. The trick is to ask what evidence each check actually provides. A test that confirms a string contains “shipped” says nothing about whether we looked up the correct customer's order.

## Code in context

This tiny check separates a verifiable fact from a generated explanation. It doesn't call a model or claim to evaluate language quality.

```python
record = {"order_id": "A100", "status": "shipped"}
answer = {"order_id": "A100", "status": "shipped"}

assert answer["order_id"] == record["order_id"]
assert answer["status"] == record["status"]
print("The structured facts match the record.")
```

## Try the idea

Add a delivery date to the answer without adding one to the record. What new check would expose the unsupported claim? Ask Copilot for a negative test, then inspect whether it tests the real obligation or merely repeats the implementation.

**A useful result:** separate checks for factual claims, authorisation and presentation.

## Read further

[Prompt engineering for GitHub Copilot](https://docs.github.com/en/copilot/concepts/prompting-and-context/prompt-engineering)

