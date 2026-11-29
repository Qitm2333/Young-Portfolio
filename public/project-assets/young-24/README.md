# Young 24 — Archive assets

- Case ID: `young-24`; canonical route: `/#/portfolio/project/young-24`.
- Captured: 2026-11-29, local browser at 1× device scale.
- Edition: the retained international / Swiss version, English interface.
- Source: a temporary `git archive 08195d9` checkout with local dependencies and the existing local font resources. This is the checkpoint before the independent-project / tag migration.
- The initial website commit is `f4921a8` (2025-12-15). “24” refers to the edition begun at age 24, not the date these screenshots were collected. Later maintenance remains visible.

## Files

- `cover.webp`: 1200px-wide capture of `project-embeds/young24/index.html?panel=overview`, using the case's frozen study parameters.
- `desktop-home.webp`, `desktop-work.webp`, `desktop-contact.webp`: 1440 × 1000 viewport captures of `/home`, `/portfolio/uiux`, and `/contact`.
- `mobile-home.webp`, `mobile-work.webp`: 390 × 844 viewport captures of `/home` and `/portfolio/uiux`.

The one-time guide was dismissed with its normal button before capture. The Home carousel uses a deterministic random seed to select the same existing project. No page structure or design styles were edited for the screenshots. These are viewport captures, not full-page images.

The case-study diagrams are separate, static documents registered in `src/data/projectEmbeds.ts`. Source values and provenance live in `src/data/young24Study.ts`. The surrounding portfolio can change style without changing these archived images. Replacing a snapshot is an explicit editorial action; document the new date and source here.
