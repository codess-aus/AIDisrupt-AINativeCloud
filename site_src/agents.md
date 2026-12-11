---
title: The model proposes, your code decides
chapter: 4
description: An agent is a loop with tools, limits and a stopping condition. The application still owns the rules.
hero: img/slides/3-agents.webp
alt: Original agents slide illustrating a model choosing steps, calling tools and receiving results.
---

An agent sounds mysterious until you draw the loop. It receives a goal, proposes an action, gets a result and chooses what to do next. Repeat until there's an answer, a limit or a reason to stop.

For our order assistant, a proposed action might be `order_status`. In a coding agent, it might be reading a file, changing a function or running a test. Different tools, same central question: who actually authorises the action?

Our software does. A model requesting a tool is not the same thing as the system granting permission. That gap is where we validate arguments, check ownership, apply limits and refuse work that falls outside the task.

Coding agents bring that pattern into the repository. Copilot can investigate a failure, edit several files and run checks. We still choose the scope, inspect the commands and review the resulting diff. The goal is not to watch every keystroke. It is to make the boundaries and the evidence strong enough that useful work can happen inside them.

> A loop without an exit strategy is a very enthusiastic incident.

Before delegating, decide what “done” means and what should stop the work. That's more valuable than adding another paragraph asking the agent to be careful.

## Code in context

This models a bounded sequence of proposed actions, not a real Copilot integration.

```python
proposals = ["read_order", "read_order", "delete_order"]
allowed = {"read_order"}
max_steps = 3

for step, action in enumerate(proposals[:max_steps], start=1):
    if action not in allowed:
        print(f"Stopped at step {step}: action not allowed")
        break
else:
    print("Step budget reached")
```

## Try the idea

Change the final proposal to another allowed read. The result should now report the exhausted budget. Explain why an allowlist and a step limit solve different problems.

## Read further

[About GitHub Copilot agents](https://docs.github.com/en/copilot/concepts/agent-capabilities/about-agents/about-github-copilot-agents)

