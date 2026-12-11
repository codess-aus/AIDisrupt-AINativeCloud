---
title: Follow one change all the way through
chapter: 24
description: The Copilot app, coding agents, cloud work and code review become most useful when they form one understandable development story.
hero: img/slides/19-end-to-end.webp
alt: Original end-to-end blueprint connecting the request path with identity, evidence and delivery.
art_note: Treat the original cloud diagram as a responsibility map. This development workflow requires no Azure services.
---

Let's connect the pieces without adding another dashboard.

We start with a defect: the assistant can return an order without checking ownership. In the Copilot app, we investigate the existing path and agree a small plan. A coding agent implements the check and its regression test. If we delegate execution to a cloud session, the scope and acceptance criteria travel with the task.

The resulting diff becomes a pull request. Copilot code review can add another perspective, while the human reviewer checks the domain rule, evidence and affected callers. Existing checks run. We accept the change only when we can explain what improved and what remains uncertain.

Later, a modernisation task extracts the lookup from a legacy module. The same test protects the ownership contract through that change.

> Different Copilot surfaces. One responsibility: understand what you're accepting.

This isn't a requirement to use every product on every task. A tiny change may be easiest in an editor. A long-running investigation may suit delegated work. The workflow should reduce friction without scattering accountability.

The interesting part is continuity. The intent in the issue, the implementation in the diff and the evidence in the review should all describe the same change.

## Try the idea

Write a pull-request summary before asking an agent to work:

```text
Problem: an authenticated customer can request another customer's order.
Change: enforce ownership inside the order lookup service.
Evidence: owner succeeds; non-owner is denied without order details.
Compatibility: the authorised response shape is unchanged.
Not included: payment actions, account changes, unrelated refactoring.
```

**A useful result:** the final diff matches that summary. If the implementation has grown a second job, split the work before reviewing it.

## Read further

[Where to use GitHub Copilot](https://docs.github.com/en/copilot/get-started/where-to-use-github-copilot)

