---
name: development
description: >
  Use when implementing, fixing, or refactoring VBI monorepo code, tests,
  build tooling, or dependencies, including related generation, documentation,
  coverage, and website acceptance. Do not use for tasks limited to authoring
  or maintaining skills, prompts, or agent instructions.
metadata:
  internal: true
---

# Development

## When to Use

- Apply this skill when the task changes application or package code, tests,
  repository build tooling, or dependencies. Select it by the work being changed,
  not merely because the task takes place in the VBI repository.
- Tasks limited to skill authoring or maintenance, including skill references,
  templates, and helper scripts under `skills/` or `.agents/skills/`, do not
  trigger this skill. Neither do prompt-only or agent-instruction-only edits
  such as updating `AGENTS.md`. Use the relevant skill-authoring workflow instead.
- For mixed tasks, apply this skill to the code, tests, tooling, or dependency
  changes and their affected consumers. Skill-only edits do not independently
  require package generation, coverage, or website acceptance.

Read [Software Entropy Control](references/software-entropy.md) for shared
ownership, source-of-truth, refactoring, and deletion rules. Module conventions
below apply to their owning packages and integrations.

## Repository-wide Coverage

- Unit-test coverage must **never decrease** in statements, branches, functions,
  or lines for any affected package. Before changing code or tooling, record a
  fresh unit-only baseline; after generation and edits, rerun with the same
  source scope and compare each metric per package. Full-suite coverage does
  not replace unit-only coverage.
- Keep providers and inclusion/exclusion rules comparable; explicitly review
  instrumentation changes. Do not remove files, ignore branches, or lower
  thresholds to pass. Raise committed thresholds when coverage improves.
- `@visactor/vbi` and `@visactor/vquery` retain **100%** coverage and thresholds
  in all four metrics.
- Coverage runs must not update snapshots or open a browser. Review behavior
  changes before explicitly updating snapshots. Report before/after percentages,
  report locations, and unresolved gaps; do not claim incomplete checks passed.

## VBI Module (`packages/vbi`)

- VBIChartDSL, VQueryDSL, and VSeedDSL remain the sources of truth for their
  respective domains. State that must be saved, restored, or reused belongs in
  the owning DSL; Builders own domain operations and DSL consistency.
- Adapters translate at integration boundaries; UI owns rendering and transient
  state. Consumers use public APIs, and capabilities must remain usable without UI.
- Expose only encodings, recommendations, and controls that carry clear domain
  terminology and real runtime effect; verify capabilities end-to-end in
  consuming integrations such as `practices/standard`.
- Keep domain terminology consistent. Practices stay independent; move shared
  capabilities into their owning packages or local utilities.

## VSeed Module (`packages/vseed`)

- Keep one chart type per file in `advanced/chart/pipeline/` and
  `spec/chart/pipeline/`. Pipeline files stay purely declarative (ordered pipe
  arrays only); place data reshaping, domain calculations, and spec construction
  in atomic pipes under `pipes/`.
- Keep each pipe atomic and focused on one responsibility. Never branch on
  `chartType` or `isPivotChart` inside an atomic pipe; compose chart-specific or
  mode-specific pipes in the pipeline via `pivotAdapter`, `encodingAdapter`, and
  a single `colorAdapter([...], [...])` per stage rather than scattering
  duplicate adapters or nesting hidden adapters inside child pipes.
- Name pipes for their owning chart domain or universal capability; export
  semantic aliases from the owning pipe module instead of borrowing another
  chart's named pipe directly. Confirm every composed pipe takes effect against
  the initialized spec shape rather than silently no-oping.
- Build specs through pure declarative transformations—no runtime event
  listeners, `WeakMap` state, direct DOM/VRender node mutations, private-field
  reflection, or in-place input mutation. Isolate synthetic helper fields,
  marks, and series IDs so internal identifiers never leak into legends,
  tooltips, or axes.
- Default to data-driven semantics and shared theme palettes/tokens (`light`,
  `dark`, `tokenTheme`); never hardcode ad-hoc colors or opinionated business
  presets (keep fixed thresholds/presets opt-in). Use `enable` for boolean
  toggles, place options by true domain ownership without duplicate aliases, and
  isolate chart-specific config schemas instead of polluting shared base types.
- Design across single-series, multi-series (dimension-grouped), and pivot
  matrix modes, supporting both discrete and continuous (`linearColor`) color
  channels (including unified pivot color domains). Format and guard all
  user-visible text—including engine-generated synthetic totals and missing
  fields—so `undefined`, `NaN`, or raw floats never render.
- Verify layout coordinate math (radius vs. region units, text baselines,
  responsive container sizes) and preserve `appear`/`update` animation parity;
  when native components cannot match target aesthetics cleanly, use lightweight
  declarative `extensionMark`s.
- Assess the impact on shared pipes, chart families, and downstream consumers
  before changing behavior. Preserve existing DSL/API semantics, defaults,
  rendering, and interactions; **no breaking changes**. Cover affected existing
  configurations with regression tests and visual acceptance, not only new cases.

## Required Task Completion

1. Identify changed packages and affected consumers. Read their `package.json`
   scripts and test configuration for generation, full-test, and coverage commands.
2. Update relevant docs, examples, and regression tests; remove obsolete cases.
   Edit the owning source or generator for generated artifacts. Keep visual-case
   manifests (lowercase kebab-case IDs/filenames) and `verify(page)` semantic
   assertions synchronized with the rendered series and component structure.
3. Run each affected package's `g` script (root `pnpm run g` for repository-wide
   generation). Inspect generated diffs, including snapshots. Report absent `g`
   scripts as not applicable.
4. After all edits and generation, run every affected package's complete tests
   and fresh coverage. A full-suite coverage run can satisfy both; run omitted
   suites separately. Focused tests, caches, and old reports do not satisfy this
   gate. If no coverage script exists, use the runner's coverage command or report
   unavailable support.
5. Fix task-related failures and coverage gaps, then repeat affected generation
   and checks. Run root `lint:check` and `typecheck` when available.
6. Complete website browser acceptance below; a successful build or unit test
   alone is insufficient.
7. Report checked packages, generation, tests, coverage comparisons and report
   paths, plus browser URLs, interactions, and outcomes. State blockers and
   unverified checks explicitly.

## Website Acceptance

- Use the Node.js and pnpm versions in root `package.json`. On a fresh checkout
  or after dependency changes, run `pnpm install --frozen-lockfile`.
- Read `apps/website/AGENTS.md`, then run `pnpm dev` from the root. It starts the
  Rspress website. Wait for compilation and use the printed URL and port with
  `/VBI/`; keep the server running during acceptance.
- Verify the home page and affected docs, examples, or playground in a browser
  (preferring `ego-browser` / `ego-lite` when available). Before refactoring
  rendering or pipeline code, capture browser baselines so visual fidelity,
  alignment, hover interactions, and animations do not regress.
- Exercise changed behavior and interactions; check rendering, console errors,
  and failed requests. Without visible UI changes, smoke-test the home page and
  a relevant example. An HTTP response alone is not browser acceptance.
- For stale output or port conflicts, inspect website processes and preview port
  `7890`; stop only the confirmed stale process and restart `pnpm dev`. Hard-refresh
  and remind the user to do the same (`Ctrl+Shift+R`).
- Keep browser acceptance separate from coverage. Fix task-related failures and
  repeat affected checks; report startup/access blockers and unverified behavior.
- Stop servers and temporary browser task spaces you started after validation
  unless the user needs them; report any server left running and its URL.
