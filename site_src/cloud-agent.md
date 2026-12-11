---
title: Delegate the task, not the accountability
chapter: 7
description: Coding agents describe a way of working. Cloud agents describe where delegated work can run.
hero: img/slides/6-delegate.webp
alt: Original delegation slide showing a clear brief, repository instructions, a sandbox and review gates.
---

“Coding agent” and “cloud agent” are not competing jobs. A coding agent plans and carries out development work. A cloud agent does that work in a hosted environment rather than on your machine.

Copilot cloud sessions let us delegate work without tying it to a local editor session. The work still needs repository access, suitable instructions and checks. Moving execution into the cloud does not move accountability out of the team.

Compare two briefs. “Make the assistant better.” Or: “Reject order lookups for the wrong customer. Add a regression test. Preserve the existing response shape. Don't touch payments.” One invites improvisation; the other gives us a result we can judge.

Repository instructions supply useful working context: where the tests live, how to run them and which conventions matter. They are guidance, not a substitute for permissions or branch protections.

When the agent returns, review the diff, the evidence and the limitations. A confident summary is not a test result. A passing test that never exercised the changed branch isn't much evidence either.

> Good delegation ends with a reviewable change, not a reassuring message.

Cloud sessions require appropriate Copilot access and may consume AI credits and compute usage. Organisation policies can restrict them. This is an optional workflow example, not a prerequisite for the local exercises.

## Try the idea

Draft an issue-sized brief, even if you don't submit it to an agent:

```text
Goal: prevent cross-customer order lookups.
Scope: order lookup and directly related tests only.

Acceptance:
- The owner can still read the order status.
- A different customer receives a permission error.
- The denied response includes no order details.
- Existing tests continue to pass.

Evidence: show the failing test before the fix and the passing run after.
Stop and explain if the ownership source is ambiguous.
```

**A useful result:** a small diff with evidence for each acceptance criterion. Keep the final approval and merge as conscious human decisions.

## Read further

[Copilot on GitHub.com and Mobile](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github) · [Cloud sandboxes](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/about-cloud-sandboxes)

