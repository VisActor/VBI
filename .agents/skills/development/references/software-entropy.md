# Software Entropy Control

Use for maintainability, refactoring, cleanup, generated-surface control, and
changes that could expand the repository's long-term maintenance cost.

## Entropy Signals

Inspect these as risk signals, not automatic defects:

- Generated files patched as the fix source instead of regenerated output.
- Large files, long methods, duplicated logic, or mixed responsibilities.
- Chart-type or mode (`isPivotChart`) branches inside shared atomic pipes,
  inline business helpers inside declarative pipeline files, or cross-domain
  named imports that blur ownership.
- Imperative runtime patches (event-driven node mutations, reflection, leaked
  internal IDs) working around declarative pipelines, or composed pipes that
  silently no-op on missing prerequisite fields.
- Legacy branches, TODO paths, compatibility aliases, dead options without
  runtime effect, stale comments, or dead exports.
- Cross-boundary shortcuts: packages depending on apps, UI rebuilding Builder
  internals, practices importing another practice's `src/*`, or LLM-created
  parallel abstractions that ignore existing boundaries.

## Optimization Habits

- Prefer deletion, simplification, extraction, or moving ownership before adding
  compatibility layers.
- Delete or inline abstractions that do not remove concrete complexity.
- Let abstractions emerge from stable repetition, not imagined flexibility.
- Keep APIs direct; add callbacks, fallbacks, generics, or configuration only
  when they make real behavior simpler.
- Name code by true semantic scope; split files by domain, builder type, or
  ownership boundary when concerns mix.
- Fix classes of problems rather than isolated symptoms: audit sibling modules
  and symmetric paths (standalone vs. pivot, discrete vs. continuous, light vs.
  dark, single vs. multi-series) in the same pass.
- Preserve visual, layout, and animation baselines during structural refactors;
  never trade visual fidelity for a naive rewrite.
- Invert dependencies to the smallest capability the caller needs.
- Self-review the full diff before completion to eliminate duplicated helpers,
  collateral edits to unrelated schemas, dead options, and stale test assertions.
- Treat "compatibility" and "depends" as insufficient reasons without a concrete
  migration need.

## Pre-Edit Questions

Identify the owner, source of truth, generated surface, deletion impact, and
validation before changing code. Deletion impact includes imports, calls,
exports, types, tests, docs, comments, generated references, and old names.

## Validation

Prove both removal and behavior: use `rg` to check deleted symbols and old names,
then follow the generation and validation gates in [SKILL.md](../SKILL.md).
