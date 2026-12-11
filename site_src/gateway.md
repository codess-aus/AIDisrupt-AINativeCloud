---
title: One entry point, explicit policy
chapter: 15
description: Consistency starts with a clear boundary. It doesn't have to start with another cloud service.
hero: img/slides/12-gateway.webp
alt: Original gateway slide showing authentication, limits, caching, routing and metrics.
art_note: This original slide features Azure API Management. The local example below teaches the policy boundary, not a deployment.
---

When every caller invents its own limits, error handling and validation, an application becomes a collection of slightly different promises.

A gateway addresses that problem by giving shared policy a home. In a large system that may be infrastructure. In a small application, the first useful step may simply be a single function through which supported requests pass.

The important distinction is between common policy and business-specific authority. A central entry point can enforce a payload limit. The order service still needs to decide whether this customer may see this order.

For our development workflow, repository checks play a similar role: a shared baseline applied to changes, whether a human or Copilot wrote them. We don't want safety to depend on which contributor remembered which command.

> Centralise what should be consistent. Keep authority where the facts live.

The code below demonstrates an input budget. It is not a production gateway, rate limiter or authentication layer. That's exactly why it's useful as a small example: we can see the one decision it makes.

## Code in context

```javascript
function acceptQuestion(text, maxBytes = 100) {
  if (typeof text !== "string" || !text.trim()) {
    throw new TypeError("A non-empty question is required");
  }
  // Measure transmitted UTF-8 bytes, not JavaScript character count.
  if (Buffer.byteLength(text, "utf8") > maxBytes) {
    throw new RangeError("Question exceeds the input budget");
  }
  return text.trim();
}

console.assert(acceptQuestion(" Where is A100? ") === "Where is A100?");
console.log("Question accepted within the input budget");
```

## Try the idea

Change the example to accept a short string of emoji. Compare byte length with `.length`. Ask Copilot for a regression test that would catch a mistaken character-based limit.

## Read further

[Prompt engineering](https://docs.github.com/en/copilot/concepts/prompting-and-context/prompt-engineering)

