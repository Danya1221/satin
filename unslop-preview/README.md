# Quantumm — Unslop preview

Design audit and interpretation based on **unslop** by Damir Sokolovsky (@heydamir), https://github.com/heydamir/unslop (CC BY 4.0). This is an independently authored design prototype, not a copy of the skill or its scripts.

## Audit
- Several oversized photo panels have the same emphasis; the opening page does not have a single clear focal point.
- Heavy uppercase labels, 800-weight headings and increasingly small sidebar labels make scanning more difficult.
- Main category links repeat as hero, featured cards, lifestyle cards, directory and sidebar.
- Two different strong colors are spread across the UI rather than confined to product photography.
- Small arrows, buttons and gaps use slightly different scales.

## Design direction
Product: a Russian-language electronics store with accessible catalog entry points.
Character: precise, tactile, warm.
World: an electronics showroom, matte paper and actual hardware finishes.
Moment: one product-family spotlight; change the artwork by selecting a category.
Signature: orange selection indicator, derived from the existing Quantumm brand.

## Changes
A consistent 4px spacing scale and quiet neutrals. Original logo and real category artwork. Type hierarchy based on size rather than constant boldness; practical, sentence-case copy. Categories remain accessible throughout navigation. One primary interactive spotlight and all actual categories in a compact directory. Support uses a single restrained action. Light and dark themes, keyboard focus, responsive navigation and reduced motion. Existing operational shop is not modified.

## Preview boundary
The standalone preview is deliberately not connected to production database, auth or order submission. Catalog, selection, search, FAQ and theme work as visual interactions. Cart/account and new arrivals are explicitly displayed as demo states. It serves only a fixed allowlist of public preview files and generated/store artwork. No credentials. No schema migration. No production service change.
