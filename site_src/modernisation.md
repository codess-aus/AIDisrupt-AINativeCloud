---
title: Modernise the app, preserve the promise
chapter: 23
description: GitHub Copilot can help untangle legacy code and plan upgrades. The real job is preserving behaviour that matters.
hero: img/slides/18-change.webp
alt: Original change-readiness slide showing versioned configuration, comparison and a reversible upgrade.
---

Most useful software already exists. It has customers, history and a handful of decisions nobody remembers making. Modernisation starts there, not on a blank canvas.

GitHub Copilot can help us understand that code, map dependencies, draft an upgrade plan and work through bounded changes. Dedicated Copilot modernisation and upgrade tooling also exists for supported ecosystems, including .NET. Language support, installation and workflows vary; use the current guidance for your toolchain rather than assuming every upgrade is identical.

We don't need to migrate anything to Azure to modernise an application. A valuable first change might separate a calculation from file access, replace a deprecated API or introduce tests around an undocumented rule.

For our order assistant, imagine an old shipping formatter that mixes lookup, policy and presentation. Before extracting it, capture the existing behaviour. Which quirks are intentional? Which are bugs? A tool can reproduce both perfectly unless we make that distinction.

> Modernisation isn't making old code look new. It's making the next change less dangerous.

Ask Copilot for an assessment before a rewrite. Follow with a plan, then one small implementation and a comparison against the baseline. If the build passes but the business rule changed, the migration isn't finished.

## Code in context

This dependency-free Python refactor demonstrates the preservation principle; it is **not** a .NET upgrade-tool simulation.

```python
def legacy_total(prices):
    total = 0
    for price in prices:
        total += price
    return total

def modern_total(prices):
    return sum(prices)

# Integer cents preserve exact monetary totals in this small example.
cases = [[], [199], [199, 350, 99]]
assert all(legacy_total(case) == modern_total(case) for case in cases)
print("The tested totals are unchanged")
```

## Try the idea

Give Copilot a small legacy function and this brief:

```text
Assess this function before changing it.
Identify observable behaviour and callers.
Add characterisation tests for the existing contract.
Propose one refactor without changing results or public signatures.
Run the same tests before and after; explain any intentional difference.
Do not upgrade unrelated packages or introduce cloud services.
```

**A useful result:** a smaller risk surface and a demonstrably preserved contract, not simply fewer lines.

For a supported .NET repository, the dedicated GitHub Copilot upgrade workflow follows assessment, planning and execution. With the upgrade tooling installed, select the **Upgrade** agent in the Copilot app, choose a supported target framework and inspect the assessment before accepting the plan. Review the affected projects, dependencies and compatibility issues. Then compare build and test results as the changes land. This is a local application upgrade, not a requirement to change hosting providers.

For a real .NET project, use the official upgrade installation and assessment guidance below. The Microsoft Learn pages were available through search indexing here, not a directly executed upgrade; this exercise makes no claim to have run that toolchain.

## Read further

[Upgrade a .NET app with GitHub Copilot](https://learn.microsoft.com/en-us/dotnet/core/porting/github-copilot-upgrade/dotnet-how-to-upgrade-with-github-copilot) · [Installation and prerequisites](https://learn.microsoft.com/en-us/dotnet/core/porting/github-copilot-upgrade/install)

