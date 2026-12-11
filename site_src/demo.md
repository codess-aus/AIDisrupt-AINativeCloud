---
title: The demo is not the system
chapter: 8
description: A happy path proves possibility. A product needs an answer for everything that happens around it.
hero: img/slides/7-problem.webp
alt: Original problem slide contrasting a short model call with five engineering responsibilities.
art_note: The original slide uses a model-service example. The exercise below is entirely local.
---

The short demo isn't the villain. Seven lines are a wonderful way to learn, to explore a model and to discover a useful interaction. The problem is mistaking the demonstration for the completed system.

Our assistant looks excellent when the customer asks the expected question, the order exists and every dependency responds. Now change one detail. The order belongs to someone else. The lookup is unavailable. The delivery date isn't known. The prompt asks the assistant to ignore the record.

Those aren't exotic corner cases. They're ordinary operating conditions.

The same is true of agent-written code. A feature can look finished in a browser while silently weakening validation or bypassing an existing rule. Copilot can help us find those gaps, but only if we ask questions that reach beyond the happy path.

> A demo proves that something can work. A production system explains what happens when it doesn't.

Technical depth doesn't require a huge deployment diagram. Sometimes it's one carefully chosen negative test and a clear explanation of why it matters. Before adding another feature, name the assumption the demo currently gets for free.

## Code in context

Missing information is not permission to invent it.

```python
def delivery_message(order):
    date = order.get("delivery_date")
    if date is None:
        return "A delivery date is not available yet."
    return f"Expected delivery: {date}"

assert delivery_message({}) == "A delivery date is not available yet."
print(delivery_message({"delivery_date": "Friday"}))
```

## Try the idea

Ask Copilot to add a test for an empty date string. Decide whether your domain treats it as missing or invalid before accepting the implementation. That decision is a product rule, not something the agent should guess.

## Read further

[Best practices for using GitHub Copilot](https://docs.github.com/en/copilot/get-started/best-practices)
