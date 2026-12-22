---
name: brand-consistency-review
description: Evaluate real brand usage across assets, code, documents and published experiences; use when the user asks whether a surface, asset or campaign actually matches their brand.
---

# Brand Consistency Review

Resolve the authenticated workspace with `brand.get_context`, discover authorized sources with `brand.sources.discover`, and use `brand.workspace.build` to establish the available identity and evidence. Inspect the actual candidate and its usage through the relevant repository, document, browser and asset readers.

Use `brand.consistency.evaluate` only when a current or explicitly supplied BrandContract and a concrete candidate are available. Use `brand.usage.find` for targeted references. Separate deterministic mismatches from model-interpreted visual or messaging differences.

Respect intentional sub-brand, campaign, product and platform variations. Do not reduce brand consistency to matching hex values or font-family strings. Cite the exact source and usage location for each material finding. Missing or stale evidence must be visible.

Do not rewrite the BrandContract or alter production assets. Return supported findings, confidence, exceptions and a human review queue.
