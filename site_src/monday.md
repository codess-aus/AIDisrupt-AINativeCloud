---
title: Start smaller on Monday
chapter: 25
description: Choose one real request path, one meaningful risk and one change you can explain.
hero: img/slides/20-monday.webp
alt: Original Monday checklist slide listing practical engineering improvements for an AI application.
art_note: Some original checklist items name Azure services. Choose the local and GitHub practices below; no subscription is required.
---

After a talk about agents, it's tempting to launch a transformation programme. Start with something smaller and more useful.

Pick a feature the team actually understands. Follow a request through it. Identify one gap that would currently surprise you: an ownership check in the wrong place, an untested fallback, a hidden business rule or a dependency nobody can explain.

Use Copilot to accelerate the investigation, not to skip it. Ask for references. Draft a bounded brief. Request a test that exposes the gap. Review the diff and the evidence together.

If you're interested in the Copilot app, begin with a read-only exploration. If you're interested in cloud agents, practise writing a task that someone else could finish without guessing. If you're interested in code review, bring a specific risk and ask for a reproducible example. If modernisation is your priority, capture behaviour before changing structure.

> One understood improvement is worth more than a dozen impressive sessions.

You don't have to adopt every surface or automate every step. The useful measure is whether the next person can understand the change, trust its evidence and continue the work.

## Try the idea

Complete these four lines for a repository you know:

```text
The behaviour we need to preserve is ...
The failure that would surprise us is ...
The smallest useful change is ...
We will know it worked when ...
```

Then remove every vague adjective from your answer. Replace “robust,” “better” and “production-ready” with an observable behaviour.

**A useful result:** a task small enough to review and important enough to matter. All the code examples in these chapters can be explored locally; paid Copilot work is optional.

## Read further

[GitHub Copilot app quickstart](https://docs.github.com/en/copilot/get-started/quickstart-copilot-app) · [Copilot plans](https://docs.github.com/en/copilot/get-started/plans)

