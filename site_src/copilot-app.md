---
title: Meet the GitHub Copilot app
chapter: 6
description: A place to direct agent work, inspect changes and stay connected to the repository, without turning every task into a context-switching exercise.
hero: img/slides/5-sdlc.webp
alt: Original agentic lifecycle slide showing planning, coding, delegation, review and operations.
---

Let's step from the application we're building to the way we build it.

The GitHub Copilot app is a desktop application for agent-driven development. It brings agent sessions, repository work and pull-request activity into one place. You can connect a local folder or repository, start a session, inspect changes and move towards a reviewed pull request.

The interesting part isn't another window with a prompt box. It's the shift from completing a line of code to directing a piece of work. We can explore the existing implementation, agree a plan, make a bounded change and evaluate what came back.

The current app offers Interactive, Plan and Autopilot session modes. Start collaboratively when the requirement is fuzzy. Plan before editing when the consequences are unclear. Give more autonomy only when the task and boundaries are understood. More autonomy isn't automatically a better setting.

For our assistant, a good first session might explain the order lookup without editing it. A second could add the missing ownership test. Parallel work is useful when tasks are genuinely independent, not when several agents are racing to rewrite the same function.

> Don't optimise for how many agents are busy. Optimise for how much useful change you can understand.

The app is available for macOS, Windows and Linux across Copilot plans; organisation policy and usage limits still apply. You don't need Azure. Reading this chapter or drafting the brief requires no Copilot access at all.

## Try the idea

Open a small repository or local folder in the app, if available. Use a planning conversation before requesting changes:

```text
Find the order lookup and its existing tests. Do not edit files yet.
Explain the request path with file and function references.
Propose one small change that prevents cross-customer access.
List the test that should fail before the fix and pass afterwards.
Keep unrelated refactoring out of scope.
```

**A useful result:** a short, verifiable plan. You should be able to point to the evidence yourself before saying “implement it.”

## Read further

[GitHub Copilot app](https://docs.github.com/en/copilot/concepts/copilot-surfaces/github-copilot-app) · [Getting started](https://docs.github.com/en/copilot/get-started/quickstart-copilot-app)

