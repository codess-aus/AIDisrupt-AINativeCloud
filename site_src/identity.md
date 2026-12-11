---
title: Identity before intelligence
chapter: 11
description: Recognising the request is the model's job. Deciding whose order may be read belongs to the application.
hero: img/slides/9-identity.webp
alt: Original identity slide describing scoped access and avoiding application secrets.
art_note: The original slide demonstrates Azure managed identity. Here we explore the same access boundary locally.
---

Imagine asking a helpful receptionist where a parcel is. You expect them to understand the question. You also expect them not to read another customer's address aloud.

Our assistant has exactly that obligation. Understanding an order number doesn't establish a right to access the order. The caller's identity must come from a trusted authentication path, not a value the model helpfully extracted from the conversation.

Keep the distinction sharp: authentication establishes who is calling; authorisation decides what that caller may do. Passing one check doesn't imply passing the other.

Copilot can help us trace these decisions through an unfamiliar application. Ask where the trusted identity enters the request and which service checks ownership. If the answer stops at the user interface, keep looking. A hidden button isn't an access control.

> The model can recognise an order number. It cannot grant ownership of the order.

For this example, a fixed caller stands in for a trusted session. It isn't an authentication implementation. That's intentional: one small example should demonstrate one boundary honestly, rather than pretending to solve the whole security model.

## Code in context

```python
def visible_status(order, trusted_customer):
    if order["owner"] != trusted_customer:
        raise PermissionError("Access denied")
    return order["status"]

order = {"owner": "C7", "status": "shipped"}
assert visible_status(order, "C7") == "shipped"
try:
    visible_status(order, "C8")
except PermissionError:
    print("Access denied before returning order data")
```

## Try the idea

Ask Copilot to add an unauthorised-caller test to a real service boundary. Check that the denial includes no private fields. Then ask which code supplies the trusted identity. Both questions need answers.

## Read further

[Copilot agent risks and mitigations](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/risks-and-mitigations)

