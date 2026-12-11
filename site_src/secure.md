---
title: A brief is not a boundary
chapter: 10
description: Instructions help an agent do the right work. Permissions limit the damage when the work goes wrong.
hero: img/art/art-secure-full.webp
alt: Secure by design artwork showing the presenter beside layered identity, safety and approval concepts.
art_note: Keep the engineering principle; no cloud identity service or subscription is needed for the exercise.
---

“Don't touch the payment code” is a useful instruction. It isn't the same thing as preventing access to payment credentials.

That distinction matters whenever we delegate to an agent. The brief establishes intent. Repository instructions explain local conventions. A sandbox constrains execution. Credentials and permissions determine what the tools can actually reach. Review decides whether the proposed change belongs in the product.

These are different layers, and they should reinforce one another.

In the Copilot app, choose local or cloud execution deliberately and understand the selected permissions. A local session doesn't automatically mean every command is harmless. A cloud session doesn't automatically mean all data is appropriate to share with it.

For our assistant, the same principle keeps a support workflow from becoming a payment workflow by accident. A tool that can only read shipping status has a smaller blast radius than a general database connection.

> Write a good brief. Then build a boundary that doesn't depend on perfect obedience.

We don't need to make agents useless to make them safer. We need to give them the smallest useful capability and a clear way to ask for more.

## Try the idea

Draft a short repository instruction, then identify which lines need enforcement outside the file.

```text
# Repository guidance
Use the existing test runner.
Keep changes limited to the requested feature.
Never include customer records in fixtures or logs.
Explain any command that changes data.
Before finishing, show the diff and relevant test results.
```

**A useful result:** an instruction file plus a separate answer to “what prevents access to real customer data?” If the answer is only the instruction file, the boundary is incomplete.

## Read further

[Custom instructions](https://docs.github.com/en/copilot/concepts/prompting-and-context/custom-instructions) · [Local sandboxing](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/about-cloud-and-local-sandboxes)

