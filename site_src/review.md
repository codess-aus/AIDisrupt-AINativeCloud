---
title: Review the change, not the confidence
chapter: 19
description: GitHub Copilot code review adds another set of questions. It doesn't remove the need for your judgement.
hero: img/slides/15-qualitygates.webp
alt: Original quality gates slide showing known cases, evaluation and a pull-request gate.
---

When an agent writes code quickly, the bottleneck moves. Producing the diff becomes easier. Understanding whether it should be accepted becomes more important.

GitHub Copilot code review can inspect changes, gather context and suggest potential fixes. Use it as another source of evidence, not as a substitute for ownership. A review comment is a hypothesis worth checking. It can be useful, incomplete or wrong.

For our assistant, a strong review asks whether the ownership check covers every entry point, whether denied responses leak details, and whether the new test would fail without the fix. That's more valuable than a long list of cosmetic suggestions.

Keep the pull request small enough to reason about. Explain the behaviour change, include the relevant evidence and identify what wasn't tested. When Copilot suggests a patch, inspect that patch too. A suggested fix is another change, not an exemption from review.

> Faster code generation makes good review more important, not less.

Copilot code review depends on your entitlement and organisation settings; paid usage and Actions compute may apply. Some organisations can enable review for members without individual Copilot licences. Check the linked availability guidance. The exercise below works as a human review too.

## Try the idea

Review this deliberately incomplete function:

```text
def show_order(order, customer):
    if customer:
        return order
    raise PermissionError("Sign in first")
```

The function establishes that a caller exists, not that they own the order. It also returns the entire record.

Optional review brief:

```text
Review this change for cross-customer data exposure.
Trace the trusted customer identity to the ownership check.
Report a concrete failing case and the affected call path.
Suggest the smallest fix and a regression test.
Do not treat authentication as proof of order ownership.
```

**A useful result:** a reproducible failure, a targeted fix and a test at the real access boundary.

## Read further

[GitHub Copilot code review](https://docs.github.com/en/copilot/concepts/agent-capabilities/agent-powered-workflows-and-operations/code-review) · [Requesting a review](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review)

