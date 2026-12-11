---
title: Give the agent a useful connection
chapter: 5
description: MCP makes tools easier to connect. It does not make every connected tool safe or every result authoritative.
hero: img/slides/4-mcp.webp
alt: Original MCP slide showing a host, client and servers exposing tools and data.
---

Once an agent can choose an action, it needs somewhere useful to send it. The Model Context Protocol, or MCP, provides a standard way for compatible hosts and servers to exchange capabilities.

Instead of building a different order-status integration for every client, we can expose a tool with a name, description and schema through a server. A compatible client can discover and call it. In Copilot, MCP can connect agent work to external tools and context.

But a standard plug doesn't make every appliance safe. Adding a server is a trust decision. We still care who operates it, what credentials it receives, what data crosses the boundary and which operations it exposes.

For a first integration, choose something boring on purpose: one read-only operation with a small response. Watch the request and response. Understand the capability before expanding it. Tool descriptions help the model choose; authorisation belongs in the service that carries out the action.

> Interoperability opens the door. Engineering decides what can walk through it.

You don't need an MCP server running to understand the contract. The small exercise below examines what a useful boundary looks like before adding transport, credentials or dependencies.

## Code in context

This is a local tool function, **not an MCP server**. It demonstrates the ownership check a real server would still need.

```python
def order_status(order, customer_id):
    if order["customer_id"] != customer_id:
        raise PermissionError("Order is not available to this customer")
    return {"order_id": order["id"], "status": order["status"]}

order = {"id": "A100", "customer_id": "C7", "status": "shipped"}
assert order_status(order, "C7")["status"] == "shipped"
try:
    order_status(order, "C8")
except PermissionError:
    print("Cross-customer lookup denied")
```

## Try the idea

Describe this function to Copilot and ask which fields a read-only tool needs to return. Reject suggestions to include customer addresses or payment information unless the task genuinely requires them.

## Read further

[Model Context Protocol in Copilot](https://docs.github.com/en/copilot/concepts/customizations/mcp)

