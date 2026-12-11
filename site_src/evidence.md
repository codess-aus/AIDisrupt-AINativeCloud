---
title: Follow the slowest step
chapter: 21
description: A faster model won't fix a slow dependency. Measure the path before replacing the fashionable component.
hero: img/slides/17-observe.webp
alt: Original illustrative trace showing one question, several hops and a downstream tool as the bottleneck.
---

The assistant takes three seconds to answer. The obvious story is that the model is slow.

Open the trace and the story changes. Most of the wait is in the downstream order-status lookup. Shopping for a faster model would leave the real bottleneck almost untouched.

The numbers in this chapter are illustrative, not a benchmark. Their purpose is to show how a little evidence can change a decision.

The same approach improves agent-assisted debugging. Don't begin with “optimise this.” Begin with a symptom, a measurement and the path that produces it. Ask Copilot to explain the evidence and propose a falsifiable hypothesis before it edits code.

> A confident diagnosis isn't the same thing as a measured one.

Then make one change and measure again. If the result contradicts the hypothesis, that's progress: we've learned something before making a larger, more expensive change.

Observability doesn't automatically tell us whether the final answer is true. It tells us where to look. Domain knowledge and behavioural checks still matter.

## Code in context

```python
steps = [
    {"name": "interpret", "ms": 320},
    {"name": "order_status", "ms": 1900},
    {"name": "format_answer", "ms": 480},
]
slowest = max(steps, key=lambda step: step["ms"])
total = sum(step["ms"] for step in steps)
assert slowest["name"] == "order_status"
print(f'{slowest["name"]}: {slowest["ms"] / total:.0%} of measured time')
```

## Try the idea

Write a Copilot debugging prompt that asks for a measurement before a patch. Include what would disprove the proposed cause. That's the difference between asking for an improvement and asking for an investigation.

## Read further

[Researching with agents](https://docs.github.com/en/copilot/concepts/agent-capabilities/choosing-and-delegating-agent-work/researching-with-agents)

