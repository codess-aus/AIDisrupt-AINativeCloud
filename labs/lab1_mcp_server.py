"""Lab 1: a whole MCP server in a few lines (MCP Python SDK v2).

In SDK v2 the class formerly called FastMCP is named MCPServer.
Run it for an agent:  uv run mcp run labs/lab1_mcp_server.py --transport streamable-http
Test it in-process:   python labs/lab1_mcp_server.py
"""
import asyncio

from mcp import Client
from mcp.server import MCPServer

mcp = MCPServer("orders")

# Fake data so the lab runs anywhere. In production this calls your order API.
ORDERS = {"A100": "shipped", "A101": "packing", "A102": "delayed: carrier backlog"}


@mcp.tool()
def order_status(order_id: str) -> str:
    """Return the fulfilment status for an order ID such as A100."""
    return ORDERS.get(order_id.upper(), "unknown order")


async def main() -> None:
    # The same server object can be connected in-process, which makes it testable.
    async with Client(mcp) as client:
        tools = await client.list_tools()
        print("tools:", [t.name for t in tools.tools])
        result = await client.call_tool("order_status", {"order_id": "A102"})
        print("A102 ->", result.content[0].text)


if __name__ == "__main__":
    asyncio.run(main())
