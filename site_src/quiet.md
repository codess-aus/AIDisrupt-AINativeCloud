---
title: Green can still be wrong
chapter: 17
description: A fast, successful request can still produce an answer nobody should trust.
hero: img/slides/14-failure.webp
alt: Original failure slide contrasting loud operational failures with quiet, confident errors.
---

Our assistant answers immediately: “Your parcel arrives tomorrow.” The request succeeded. The latency looks excellent. The customer is delighted.

Except the shipping record never said tomorrow.

That's the quiet failure. Two hundred OK. Fast. Confident. And wrong. Infrastructure monitoring may tell us that a request completed, but it doesn't establish that the answer deserved anyone's trust.

Agent-generated changes can fail quietly too. A refactor preserves the happy path while weakening validation. A test passes because it mocks away the behaviour we needed to check. A migration looks tidy but changes an important rounding rule.

This is why we need more than green dashboards and a positive agent summary. We need examples that challenge the obligations of the system, review that asks what might have changed, and evidence that reaches the real boundary.

> The dangerous answer isn't always the one that looks broken. Sometimes it's the one that sounds most reassuring.

Copilot can help generate candidate failure cases. Humans still need to decide which cases matter and whether the tests actually capture them.

## Code in context

```python
record = {"status": "shipped", "delivery_date": None}
answer = {"status": "shipped", "delivery_date": "tomorrow"}

unsupported = [
    field for field, value in answer.items()
    if value != record.get(field)
]
assert unsupported == ["delivery_date"]
print("Unsupported claim:", unsupported[0])
```

## Try the idea

Write a second case where the answer correctly says the date isn't known. Ask Copilot to preserve that uncertainty in user-facing text. “We don't know yet” can be the most accurate and useful answer.

## Read further

[Responsible use of Copilot](https://docs.github.com/en/copilot/responsible-use)

