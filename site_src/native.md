---
title: A different kind of building
chapter: 2
description: AI native is not a chat window bolted onto an old application. It is a different set of design questions.
hero: img/art/art-cloud-full.webp
alt: AI Native Cloud artwork showing the presenter, her puppy and connected clouds above Perth.
---

Our assistant has a simple job: help a customer understand what's happening with an order. The model understands the question. The order system knows whether the parcel actually shipped. Those are different kinds of knowledge, and confusing them is where trouble starts.

An AI-native design makes that distinction deliberate. It uses a model for the flexible work, such as interpreting a request or explaining a result, and ordinary software for the commitments: permissions, calculations, state changes and records.

Think of it as a new colleague joining an existing team. We don't give them a company-wide password and hope their judgement improves. We give them useful context, a clear responsibility and an escalation path.

GitHub Copilot changes the development side in a similar way. We can ask an agent to investigate code or implement a bounded change. But the repository still needs a way to establish what is allowed and whether the result works.

> Intelligence is a capability. Trust is a system property.

The useful question is not “where can we add AI?” It's “which part of this experience benefits from judgement, and which part needs a guarantee?” That question makes the assistant smaller, clearer and easier to test. It also makes our briefs to Copilot much better.

## Try the idea

Choose a feature you know. Write two sentences: what may the model suggest, and what must the application enforce? For order support, “explain the shipping record” belongs in the first sentence; “only reveal the signed-in customer's order” belongs in the second.

Optional Copilot prompt:

```text
Read the request path for this feature without editing files.
Separate model-assisted decisions from deterministic checks.
Cite the functions that enforce permissions and state changes.
Identify one assumption that needs a test, not a better prompt.
```

**A useful result:** an evidence-backed map of responsibilities, not a list of places to insert a model.

## Read further

[Best practices for using GitHub Copilot](https://docs.github.com/en/copilot/get-started/best-practices)

