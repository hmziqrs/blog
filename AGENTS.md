# AGENTS.md

- Before building UI run `bunx hmziq-brand find "<need>" --compact`; compose the primitive and driver it names. Run `bunx hmziq-brand families --compact` before adding any component.
- Never add a component that only presets another component's prop: use the family recipe `bunx hmziq-brand show <Name> --section recipes` lists instead.
- Every new shared component needs a family or a job and a docs entry; run `bunx hmziq-brand find` first so it does not copy a kit piece.
- Framework: astro (auto-detected by hmziq-brand find/show).
- Load the `code-comments` skill before writing, editing, or reviewing code.
