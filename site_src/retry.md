---
title: Try again, but not forever
chapter: 16
description: A retry is a design decision. Repeating the same mistake faster is not resilience.
hero: img/slides/13-client.webp
alt: Original client resilience slide explaining retryable errors, backoff, jitter and fallback.
---

A 429 is not an edge case. It's Tuesday.

When a dependency is busy, the immediate temptation is to ask again. But if every caller retries at exactly the same moment, the system receives another wave just as it tries to recover. We haven't solved the overload; we've scheduled an encore.

Exponential backoff increases the delay between attempts. Jitter spreads callers across that delay. An overall deadline and attempt limit stop a temporary problem from holding a user hostage.

Not every failure deserves a retry. Invalid input needs fixing. Missing permission needs a different decision. And a write that may already have succeeded needs a strategy for avoiding duplicate effects.

Copilot can help inspect existing retry logic, but give it the policy rather than asking vaguely for “robust error handling.” Specify which failures are transient, what the budget is and what the user should see when the budget is exhausted.

> Resilience is knowing when to stop, and still treating the customer well.

This example computes a schedule only. It doesn't contact a service or make you wait.

## Code in context

```python
import random

rng = random.Random(7)  # A repeatable demonstration, not production randomness.
delays = [rng.uniform(0, min(8, 0.5 * 2**attempt)) for attempt in range(4)]
assert len(delays) == 4
assert all(0 <= delay <= 8 for delay in delays)
print("Retry delays:", [round(delay, 2) for delay in delays])
```

## Try the idea

Remove the jitter by replacing the random delay with the upper bound. Explain what happens when a thousand clients all follow that same schedule. Then describe why adding jitter still doesn't make it safe to repeat an unprotected payment.

## Read further

[Using Copilot effectively](https://docs.github.com/en/copilot/get-started/best-practices)
