# Contributing

[简体中文](./CONTRIBUTING.zh-CN.md)

The canonical repository is [VisActor/VBI](https://github.com/VisActor/VBI); VSeed lives in `packages/vseed`. The old VisActor/VSeed address is not a second workflow entry. Branch from `main` and target `main`. Use [Issues](https://github.com/VisActor/VBI/issues) for problems and proposals, the English/Chinese PR templates for submissions, and Conventional Commits.

## Local development and validation

Use Node.js >=24.12.0 and pnpm10.26.1 as specified by root package.json. Code, test, build and dependency changes follow the [development guidelines](.agents/skills/development/SKILL.md), including existing coverage, generation and website acceptance requirements.

```sh
pnpm install --frozen-lockfile
# Record affected-package unit coverage before changes; VSeed example:
pnpm --filter @visactor/vseed run test:unit:coverage
# After changes, generate and run complete tests, coverage and checks:
pnpm --filter @visactor/vseed run g
pnpm --filter @visactor/vseed run test:coverage
pnpm --filter @visactor/vseed run test:unit:coverage
pnpm run format:check
pnpm run lint:check
pnpm run typecheck
```

Include all affected packages and consumers; use `pnpm run g` for repository-wide generation. Compare statements, branches, functions and lines per package with the same source scope. No metric may decrease; full-suite coverage does not replace the unit-only baseline. VBI/VQuery retain 100% in all four metrics. Inspect generated and snapshot diffs rather than accepting behavior changes blindly. Product CI runs `pnpm run build` and `pnpm run test:coverage`; existing Lint, Typecheck and changeset checks also apply.

For code changes, follow the development guidelines to inspect the website home page and affected examples, exercise real interactions, and check console/network errors. Stop the `pnpm dev` server afterward. Website acceptance does not replace VSeed's frozen two-sided comparison below. Markdown/agent-guidance-only changes require document and link checks, not product builds, coverage reruns or a website server; changes to generators, examples or site behavior require the corresponding development checks.

## PR checks and merge process

### Scope

Open a PR against `main` and mark it **Ready for review** when it is ready for CI. Same-repository PRs are eligible after the original activation cutoff (2026-11-06 14:05 UTC). PRs from any fork are eligible if created strictly after **2026-11-27 09:25:24 UTC**. For VBI, the full diff must touch `packages/vseed/`, including renamed or deleted files. Other target branches retain their existing CI rules.

For a fork PR, check **Bug Server CI** on the current commit. If GitHub requests approval, a maintainer reviews the changes and clicks **Approve workflows to run**. After the handoff succeeds, the controller dispatches [Fork unit tests](.github/workflows/fork-unit.yml) in the upstream repository. Check that run and the Bot summary for the current head and base. Photo results are available for review; fork runs do not update baselines.

Stable CR and GitHub Actions have independent scopes. Stable CR covers new and revised non-draft PRs across the repository after its initial baseline; the advisory workflow's branch and path restrictions do not narrow CR. Missing workflow output does not waive tests or human review. Legacy Photo CI handles unclaimed PRs and push events only under its existing triggers; maintainers coordinate screenshot ownership, so do not dispatch a duplicate batch.

### Before submitting

- Run relevant unit tests, build/type and style checks. For features, fixes or coverage gaps, add deterministic regression cases or strengthen existing ones. Interactions must exercise real actions and assert the resulting state.
- For product, rendering, interaction, dependency or visual-case changes, run the default full comparison in the [visual guide](packages/vseed/__tests__/visual/README.md) before submitting. Focused cases/directories help during development; self-comparison only checks determinism and cannot replace the official baseline comparison. “Full” means the current manifest, not all product behavior.
- For documentation-only changes, check links, commands, versions and actual behavior. Explain why product tests were not run; do not manually rerun models or dispatch Photo just for documentation. Existing CI and automated workflow triggers still apply after submission.
- Keep PR descriptions minimal using the [English template](.github/PULL_REQUEST_TEMPLATE.md) or [Chinese template](.github/PULL_REQUEST_TEMPLATE/pr_cn.md): Before/After summary, 1–3 module-level code change bullets, before/after screenshots for UI or rendering changes, a concise verification table with concrete outcomes and scope, and optional notes (skipped checks, blockers, verified BugServer `caseId`). Omit sections that do not apply instead of leaving `N/A` or placeholders. Errors are not passes. Do not skip assertions, relax thresholds or replace baselines to hide failures.
- Follow the [case authoring guide](packages/vseed/__tests__/visual/cases/README.md). Only administrators of the corresponding product may create platform cases; other contributors supply reproduction material. Never invent IDs. See [BugServer case collaboration](packages/vseed/__tests__/visual/BUGSERVER_CASE_WORKFLOW.md) (Chinese).

### After submitting

Check the current head, comparison base and report version before reading the Bot Review, Actions runs and PR summary. The three automated recommendations are CR, unit tests and Playwright; other repository CI checks may also apply.

| Result          | Action                                                                                                                                                                                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CR Review       | Fix findings or provide evidence; closing a discussion does not prove a fix                                                                                                                                                                                 |
| Unit tests      | For fork PRs, check the upstream `fork-unit.yml` run. For same-repository PRs, check `test.yml`, the `Tests` job and `Run tests and enforce coverage thresholds`; also check Lint and Typecheck; missing, skipped, running or failed results are not passes |
| Playwright      | Inspect full comparison images, assertions and difference analysis; execution errors are not acceptable visual changes                                                                                                                                      |
| BugServer Photo | Automatically executed, manually reviewed, report-only; differences, missing baselines, errors and incomplete results remain visible without blocking the three recommendations                                                                             |

Passing all three checks or reaching completed does not mean every Photo test passed. Contributors without platform access should request maintainer help; do not publish internal reports, business data, private logs or credentials.

### Status and next action

| Summary status                    | Action                                                                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Queued / running                  | Wait for the current stage; no result is not a pass                                                                            |
| Changes or investigation needed   | Fix the issue, add coverage or provide verifiable evidence                                                                     |
| Blocked                           | Read the action item; ask maintainers about permissions, services or recovery                                                  |
| Awaiting approval                 | Maintainer checks all three results and manually reviews Photo for the current revision                                        |
| Awaiting merge                    | The three recommendations are complete; inspect Photo and any saved selection, then merge manually subject to repository rules |
| Merged / baseline processing      | Check selected-baseline results when selection is enabled; otherwise automatic updates remain skipped                          |
| Completed                         | Workflow cleanup finished; original Photo differences and errors remain                                                        |
| Superseded / closed without merge | Read the new revision's result, or treat the PR as unmerged; neither implies a baseline update                                 |

A new head or comparison base requires version checks and necessary reruns. Old results cannot prove the new revision passed; verify current results and any saved Photo selection again for each new commit. If a summary is missing, check repository, target, creation time, draft status and changed paths before contacting maintainers.

### Approval, merge and recovery

GitHub Approve is an audit record in this workflow. Maintainers may merge manually after checking CR, unit tests, Playwright and Photo for the current commit. GitHub branch protection and repository review requirements still apply. The Bot does not change those rules, approve, or merge.

For PRs explicitly enabled for Photo selection, BugServer shows the current images and short explanations. New candidates are selected by default. Inspect each item, deselect any baseline that should stay unchanged, and save successfully before merging. The server's saved revision is authoritative; an unsaved draft has no effect. Default selection does not overwrite a saved manual choice.

After merge, only the selected baselines in that revision are updated. Unselected items stay unchanged. Writes still verify the frozen commit, three checks, merged content, save time and original baseline. Stale versions, post-merge selections and conflicts are not silently accepted. Ask maintainers to resume the original task after a timeout or partial success; do not dispatch another batch or change request IDs.

Photo remains report-only. An unavailable selection list, including more than 20 differences, incomplete explanations or execution errors, adds no merge gate and does not update baselines. PRs without this capability retain their existing mode. Baseline updates do not rewrite the original Photo report, and completed does not mean Photo passed.

For help, provide the PR, current SHA, Review/CI links and a public-safe error description. Do not edit managed summaries or hidden markers, repeatedly reopen PRs, delete state, change request IDs or dispatch duplicate batches. Maintainers recover the original task. Stop test servers, browsers and child processes you started when finished.
