---
title: Autonomy is a permission budget
chapter: 13
description: Read, suggest, request approval, act. Different consequences deserve different levels of freedom.
hero: img/slides/11-scope.webp
alt: Original scoped tools slide showing risk levels, approval and an audit trail.
---

A wrong sentence is a problem. A wrong refund is a different category of problem.

Our assistant shouldn't receive one enormous “can use tools” permission. Reading an order, suggesting an address correction and issuing a refund have different consequences. The permission model should reflect that.

The same applies when working with Copilot. Letting an agent inspect files is not the same decision as letting it run a migration, publish a package or change a protected branch. Choose autonomy to match the consequence, not to make the session look impressive.

Approvals should be specific. If someone approves a refund of a particular amount for a particular order, that approval shouldn't silently become permission for a different transaction later.

> Give the agent a useful job, not an unrestricted job title.

The small example below separates read access from a consequential action. It's a sketch of a policy check, not an approval system. In a real application, the approval must come from a trusted workflow and bind to the exact action and arguments.

## Code in context

```python
def permit(action, approval=None):
    if action["type"] == "read_status":
        return True
    expected = (action["type"], action["order_id"], action["amount"])
    return approval == expected

action = {"type": "refund", "order_id": "A100", "amount": 20}
assert not permit(action)
assert permit(action, ("refund", "A100", 20))
assert not permit(action, ("refund", "A100", 200))
print("Approval must match the specific action")
```

## Try the idea

List three actions a coding agent could take in your repository. Rank them by reversibility. Which need a human decision before execution, and which can safely proceed with a good audit trail?

## Read further

[Choosing the right AI tool](https://docs.github.com/en/copilot/concepts/agent-capabilities/choosing-and-delegating-agent-work/ai-tools)

