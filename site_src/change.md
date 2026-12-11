---
title: Change without the cliff edge
chapter: 22
description: A dependable system is not frozen. It is designed so that improvements can be understood, compared and reversed.
hero: img/art/art-change-full.webp
alt: Change artwork showing the presenter comparing versions and a small measured rollout.
art_note: The artwork shows a cloud rollout. The chapter uses a local comparison and Git workflow instead.
---

Our assistant will change. The prompt will evolve, dependencies will age, tests will improve and the underlying application will need attention.

The goal isn't to prevent that movement. It's to make each change smaller than our ability to understand it.

Version the material that changes behaviour. Record the baseline. Compare the candidate against the same obligations. Decide what would count as a regression before you see a particularly charming new answer.

Copilot makes experimentation easier, which is wonderful. It also makes it easy to produce more changes than a team can meaningfully review. Keep exploration separate from acceptance. Several possible implementations can be useful; one focused pull request is usually easier to evaluate.

> Upgrade with evidence, not applause.

For local work, branches and small commits give us a simple place to begin. In a deployed system, gradual rollout and rollback may add further protection. Neither approach replaces compatibility checks or testing.

We're about to use this thinking for app modernisation: not rewriting everything because a tool can, but deliberately preserving what the application promises while changing how it delivers it.

## Try the idea

Prepare a change brief before editing:

```text
Current behaviour:
The assistant returns "date unknown" when no delivery date exists.

Candidate change:
Improve the explanation without adding a delivery promise.

Compare:
Known date, missing date, delayed parcel, unavailable lookup.

Reject:
Any candidate that invents a date or exposes another customer's data.
```

**A useful result:** the decision criteria survive contact with the attractive demo. Ask Copilot to explain a tradeoff, not just advocate for the code it produced.

## Read further

[Delegating and parallelising agent work](https://docs.github.com/en/copilot/concepts/agent-capabilities/choosing-and-delegating-agent-work/delegating-and-parallelizing-work-with-agents)

