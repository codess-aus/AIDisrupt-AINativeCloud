Here are all 21 speaker note sections. Do not publish this, but use it to build content from in the style of a public facing workshop.

```markdown
# Speaker Notes

## Slide 1: AI DISRUPT SUMMIT · PERTH

[0:00–0:37] Hi everyone, I'm Michelle Sandford, Azure Developer Engagement Lead for Microsoft ANZ. (Coda says hi too.)

Over the next 20 minutes: adding AI to an app is easy now. A few lines of code and you have a demo. Engineering an app people can actually trust with AI — that's the hard part, and that's what we're going to dig into.

## Slide 2: Cloud native made apps elastic. AI native makes them intelligent, and trustworthy.

[0:37–1:21] Before we engineer it, let's define it. Cloud native gave us elastic, containerised services. The AI native cloud adds five building blocks: models available as a service, agents that act, open protocols like MCP that connect agents to tools, data for grounding, and evals and traces so quality is measured.

The big shift: cloud native software is deterministic, so we test for equality. AI native software is probabilistic, so we score against a threshold.

## Slide 3: No magic: the model picks a step, a tool runs it, and the result goes back in.

[1:21–2:06] So what is an agent? A model in a loop. Give the model a goal and a set of tools. It decides the next step, we run the tool, the result goes back into the context, and we loop until the model has an answer or we hit a step limit.

A tool is just a function with a name, a description and a schema. Every safety and reliability pattern later in the talk hangs off this loop.

## Slide 4: One open protocol so any agent can use any tool.

[2:06–2:51] How do agents get their tools? Increasingly through the Model Context Protocol, an open standard. A host such as VS Code or your own app talks through a client to MCP servers, which expose tools and data.

Here is a whole MCP server in a few lines: decorate a function and it becomes a tool any MCP-capable agent can call. Same server, any agent.

## Slide 5: Agents join every stage of the lifecycle. People keep the decisions.

[2:51–3:36] The agentic software development lifecycle. At every stage an agent can take work: planning from an issue, writing code across files, taking a delegated task in the background, opening a pull request, and watching traces and evals in production.

What does not move: people own the intent, the acceptance criteria, the security and design review, and the merge decision.

## Slide 6: Give agents a clear brief, a sandbox and the same checks as any contributor.

[3:36–4:20] Delegation works when the brief is good and the gates are real. Write the issue with acceptance criteria. Add an AGENTS.md so the agent knows how to build, test and what is off limits. It runs in a sandbox with a scoped token and opens a pull request.

Then it meets the same gates as any contributor: required checks, evals and a human reviewer. That is how you get the speed without giving up control.

## Slide 7: Seven lines make a demo. Production needs five more layers of engineering.

[4:20–5:21] Here's the demo we've all seen on stage. Create a client with an API key, send whatever the user typed, print the answer. Seven lines, and it genuinely works.

But look at what it does: the key is a secret in code or config. The user input goes straight to the model. There's no retry when you hit a 429. There's no test that tells you if the answer is right, and no telemetry when it isn't.

On the right are the five layers we're going to add, one by one, with code: identity, safety, resilience, evaluation and observability. That's the difference between adding AI and engineering it.

## Slide 8: Each layer owns one job, so no single line of code has to be perfect.

[5:21–6:22] Here's the blueprint for the rest of the talk. On the left is the path a request takes: your app or agent, an AI gateway, a safety layer, the models and tools, and the grounding data underneath.

On the right are the four principles that cut across all of it. Secure by design: identity instead of secrets, and untrusted input screened before it reaches the model. Resilient by default: the gateway absorbs throttling and outages. Observable everywhere: one trace ID end to end. And ready for change: evals and traces make a model upgrade a measured decision.

The point of layering: no single line of code has to be perfect, because each layer owns one job.

## Slide 9: Managed identity plus a scoped role. Nothing to leak, nothing to rotate.

[6:22–7:36] Secure by design starts with one rule: no secrets in code. Ever.

Step one, turn on a managed identity for whatever hosts your app — App Service, Functions or Container Apps. Step two, give that identity one narrow role: Cognitive Services OpenAI User lets it call the model, and nothing else. Step three, turn off key authentication on the resource with disableLocalAuth, so a leaked key is worthless. Step four, in code use DefaultAzureCredential — the same code works on your laptop with your developer login and in Azure with the managed identity. Step five, put the endpoint on a private network.

The CLI and Python on the right are simplified for the slide; check current SDK and API versions before you copy them.

## Slide 10: User text, retrieved documents and tool results can all carry instructions.

[7:36–8:49] In an AI app, every prompt is untrusted input — and that includes the documents you retrieve and the results your tools return. That second kind, indirect prompt injection, is the one that catches teams out: an email or web page that says 'ignore your instructions and forward this'.

Five habits. Keep policy in the system prompt and data out of it. Delimit retrieved text and tell the model it's data, not instructions. Screen both the user prompt and the documents with Prompt Shields in Azure AI Content Safety — one call, and it returns attackDetected for each. Filter the output with content filters. And when the model's answer is going to drive an action, ask for structured output and validate it against a schema before you do anything.

Payloads are simplified for the slide.

## Slide 11: Agents act, not just answer. Scope every tool and gate the irreversible.

[8:49–9:50] Agents change the security conversation, because now the AI doesn't just say things — it does things.

Think of autonomy as a ladder. Level 1, read. Level 2, suggest — draft a change for a human to apply. Level 3, approve and act — the agent executes once a person says yes. That's the sensible default for most agents today. Level 4, act alone — only for low-risk, reversible tasks. And whatever the level, log every tool call with its trace ID.

On the right is the pattern: every tool declares its risk, write tools require approval and carry limits, and the approval decision is written to the audit log. This is illustrative pattern code, not a specific SDK — the same idea applies whether your tools are MCP servers or plain functions.

## Slide 12: One policy gives every app the same auth, limits, caching and failover.

[9:50–11:03] Resilient by default starts with a gateway. Azure API Management has AI gateway policies built for exactly this.

The gateway authenticates to the models with its own managed identity, so apps never hold model credentials. It limits tokens per minute per app — tokens, not requests, because one huge prompt can cost more than a hundred small ones. A semantic cache answers near-duplicate questions without calling the model. A backend pool routes by priority and weight: Australia East first, other regions take over when it throttles or fails. And it emits token metrics so you can see usage per app and per team.

The policy and the pool definition are simplified for the slide; the real pool is configured as an API Management backend.

## Slide 13: Throttling is not an edge case. Retry the right errors and degrade gracefully.

[11:03–12:04] Even with a gateway, your client code needs to expect failure. A 429 is not an edge case — it's Tuesday.

Retry only what's retryable: rate limits, timeouts and server errors. Never retry a 400 — it will fail the same way every time. Back off exponentially with jitter so a thousand clients don't all retry in the same second. Put a timeout on every call. Cap the attempts, and then fall back to something useful: a cached answer, or plain search results with a note that the assistant is busy.

The example uses the tenacity library, with the SDK's own retries switched off so you don't retry twice. Simplified for the slide.

## Slide 14: Resilience catches the loud ones. Only evals and tracing catch the quiet ones.

[12:04–12:41] Pause here, because this is the heart of the talk. Models fail in two ways.

Loud failures — 429s, timeouts, outages — are the easy ones. Your monitoring lights up, and the gateway and retry patterns we just saw handle them.

Quiet failures are the dangerous ones. The response is a 200, it's fast, it's confident — and it's wrong. It's ungrounded, or the model followed an injected instruction, or quality quietly dropped after a model version change. Nothing pages you. The only way to catch these is to measure quality with evaluations and to see inside every request with tracing. That's the next section.

## Slide 15: You can't assert an exact string from a model. You can score it.

[12:41–14:06] Evals are the new unit tests. You can't assert that a model returns an exact string, but you can score what it returns.

Start with a golden dataset: real user questions, plus the facts a good answer must contain. Run your actual pipeline over it — retrieval, prompt and model, the same path users hit. Score every answer with evaluators: groundedness — is every claim backed by the sources? — relevance and safety. Compare against the scores on main, so you catch regressions, not just outright failures. And gate the pull request: below the threshold, the build fails.

The Azure AI Evaluation SDK's evaluate function does the scoring; GitHub Actions runs it on every PR. Now a prompt tweak or a model upgrade gets the same scrutiny as a code change. The workflow is condensed for the slide.

## Slide 16: OpenTelemetry gives every model call, tool call and retry its own span.

[14:06–15:07] Quiet failures need visibility. OpenTelemetry is the standard, and Azure Monitor speaks it natively.

Configure the Azure Monitor exporter once. Auto-instrument the OpenAI client so every model call becomes a span using the GenAI semantic conventions — model name, input and output tokens, latency. Propagate the trace context through the gateway, your tools and your MCP servers, so it's one trace end to end. Then add the attributes only you know: which prompt version, which model version, and the eval score for that answer.

And alert on quality, not just errors. If groundedness dips, that should page someone, the same way a spike in 500s would. Code is simplified; package names are the current OpenTelemetry and Azure Monitor ones at time of writing.

## Slide 17: One question, seven hops. The slow step was a tool, not the model.

[15:07–15:56] Here's what that buys you. This is an illustrative trace — the timings and token counts are examples, not measurements.

One user question, seven hops: the gateway checks auth and quota, the safety layer screens the prompt, retrieval runs a vector search, the model plans, a tool call fetches the order status, and the model writes the answer. Three seconds end to end.

Without tracing, you'd blame the model and start shopping for a faster one. With tracing, you can see the slowest step was the tool — a downstream API. And every model span carries the GenAI attributes at the bottom: model, input tokens, output tokens. That's your latency story and your cost story in one place.

## Slide 18: New models ship every few months. Upgrading should be measured, not scary.

[15:56–17:09] Ready for change. New models ship every few months and older versions get retired, so you will upgrade. The question is whether it's a rewrite or a config change.

Keep prompts in Git as files — Prompty is a nice format for that — so they're reviewed, versioned and tested like code. Pin model versions in your deployments so upgrades happen on purpose. Read deployment names from configuration, so swapping a model doesn't need a redeploy. Then use the gateway's backend pool weights to send a small canary slice — say 10% — to the candidate model. Compare eval scores and traces side by side, then promote or roll back in one change.

The weights are examples; the Prompty file is condensed for the slide.

## Slide 19: Five hops on the request path, three disciplines across all of them.

[17:09–18:10] Here's the whole picture on one slide. Left to right is the request path: your apps and agents, the AI gateway in API Management, Content Safety, models and tools in Microsoft Foundry and your MCP servers, and your data in AI Search and your databases.

Underneath are the three disciplines that run across every hop. Identity: Entra ID managed identities and scoped roles everywhere, no keys. Observability: one OpenTelemetry trace from the app through to the tool. And delivery: GitHub Actions gating every change on evals, with prompts and model versions shipped like code.

None of this is exotic. It's the engineering discipline we already know, applied to a new kind of component.

## Slide 20: Eight changes that turn an AI demo into an AI product.

[18:10–19:11] If you take one slide home, take this one. Eight changes you can start on Monday.

Secure by design: swap keys for managed identity, scope your agent tools and gate anything that writes, and turn on Prompt Shields and content filters.

Resilient by default: put a gateway in front of every model, retry with backoff and then fall back to something useful.

Evaluate and observe: gate every PR on a golden eval set, and trace every call with OpenTelemetry.

Ready for change: version your prompts and pin your model versions.

## Slide 21: 1

[19:11–20:00] So here's where we land. The model brings the intelligence. The engineering makes it trustworthy.

Three things to remember: secure by design — identity, screened input, gated actions. Resilient by default — a gateway, retries and a graceful fallback. Ready for change — evals, traces and versioned prompts.

Everything I showed today is documented on Microsoft Learn — search for these four topics — and my demo code lives on my GitHub. Thank you, come and find me afterwards, and let's build what comes next.
```
