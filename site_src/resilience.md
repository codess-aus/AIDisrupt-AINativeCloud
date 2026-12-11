---
title: Plan for an imperfect Tuesday
chapter: 14
description: Dependable software is designed around the fact that useful dependencies sometimes fail.
hero: img/art/art-resilience-full.webp
alt: Resilience artwork showing the presenter beside request routing, retries and fallback paths.
art_note: The artwork uses cloud architecture as a metaphor. Nothing needs to be deployed.
---

The customer doesn't care which dependency had a difficult morning. They care whether the assistant tells them something useful and honest.

That changes how we think about resilience. The goal isn't to make every request succeed at any cost. It's to limit the disruption, preserve the important guarantees and make the next step clear.

For order support, a fallback might offer a human handoff or show a previously verified status with its timestamp. It shouldn't quietly invent an answer to hide the failure. A graceful lie is still a failure.

Copilot can help us design those paths by examining how exceptions travel through the code. Ask what the user sees when the lookup times out. Ask whether a fallback is distinguishable from a current result. Ask whether the system retries an operation that might already have changed state.

> Resilience isn't pretending nothing failed. It's handling failure without abandoning the person.

We can reason about most of this locally. We don't need a cloud subscription to simulate an unavailable dependency or test the message it produces.

## Code in context

```python
def support_response(lookup):
    try:
        return {"source": "live", "status": lookup()}
    except TimeoutError:
        return {
            "source": "unavailable",
            "message": "Order lookup is unavailable. Please try again or contact support.",
        }

def unavailable():
    raise TimeoutError("Simulated dependency timeout")

result = support_response(unavailable)
assert result["source"] == "unavailable"
print(result["message"])
```

## Try the idea

Ask Copilot to add a test showing that an unexpected programming error is **not** swallowed by this fallback. Catch the failures you understand; don't disguise every error as a successful response.

## Read further

[Best practices for Copilot](https://docs.github.com/en/copilot/get-started/best-practices)

