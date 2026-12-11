---
title: Make quality something you can discuss
chapter: 18
description: A handful of well-chosen examples can turn a vague argument about quality into a concrete engineering conversation.
hero: img/art/art-evaluate-full.webp
alt: Evaluate artwork showing the presenter investigating a successful response with a hidden quality problem.
---

“The answers seem better” is an understandable first impression. It isn't a release criterion.

Start with a small set of real tasks and explicit obligations. For our assistant: identify the correct order, avoid exposing another customer's data, preserve uncertainty about delivery dates and offer a useful next step when the lookup fails.

Some obligations can be checked exactly. Others need a rubric and human judgement. A friendly explanation might vary in wording without changing its meaning. An unauthorised disclosure is not redeemed by being unusually friendly.

Copilot can help draft examples, identify gaps and write the test harness. It shouldn't quietly define success on its own. Review the cases with someone who understands the domain, especially the cases where a plausible answer would be harmful.

> If changing a prompt can change the product, that change deserves evidence.

Avoid one big score that hides everything interesting. Report the dimensions separately. A gain in helpfulness mustn't average away a failure in access control. This is a tiny exercise, not a full evaluation platform: one obligation, two cases, a result you can inspect.

## Code in context

```python
cases = [
    {"name": "known status", "expected": "shipped", "actual": "shipped"},
    {"name": "unknown date", "expected": None, "actual": "tomorrow"},
]
failed = [case["name"] for case in cases if case["actual"] != case["expected"]]
assert failed == ["unknown date"]
print("Needs attention:", ", ".join(failed))
```

## Try the idea

Add a case for the wrong customer. Decide whether it should block release regardless of all other results. Explain that decision in the pull-request brief before asking Copilot to implement the gate.

## Read further

[Copilot best practices](https://docs.github.com/en/copilot/get-started/best-practices)

