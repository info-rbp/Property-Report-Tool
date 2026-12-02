# Live sales brochure — flexible draft v2

The authenticated workspace is at /sales-brochure, accessible from the Properties dashboard. Existing report editor sign-in and staff/admin roles apply. It is a single shared internal review draft, independent of property reports.

## Storage and release
Migration 0004 seeds the original 23 pages. Migration 0005 adds a singleton document structure record and one optional welcome-letter record (stable ID 24). It is additive, idempotent and leaves existing page IDs, copy, revisions and R2 keys untouched. Apply both migrations on new environments, and apply 0005 to production before deploying the v2 editor. The legacy page list remains compatible with the previous Worker; the v2 document endpoint reads the saved order and optional letter. Page edits and document settings have independent optimistic revision checks. Images remain private R2 objects, with immutable previous versions retained for recovery.

## Editing
Drag pages, use move up/down or select a destination position. Cover ID 1 stays first. The welcome-letter template can be inserted after the cover, moved, edited, removed and restored; removing it does not delete its saved content or photo. Existing pages retain stable IDs. Footer page numbers follow the draft order; the original source-page references on pages 5, 12 and 15 resolve automatically. For new references, use [[page:ID]], where ID is shown in the editor. New literal page numbers are not automatically interpreted as references.

## Design and render
The shared measured A4 SVG preview and jsPDF renderer use the original navy/cyan palette by default, with a full-page navy cover, compact repeating header/footer, restrained cards, consistent photography, clear heading hierarchy and adaptive spacing. The optional ProInspect editorial palette applies exact deep green #102E35, ink #142F38, teal #147B79, warm gold #E6BD84, stone #F5F3EE, sage #E9EFEC, border #DCE5DF and body #4A6067 from the owner-authorised Public Website Design Guide v1.1 (29 November 2026). This is an A4 adaptation of the existing website guide, not approval of new commercial content. Cover backgrounds remain full-page in both themes. Adaptive layout tries alternative content arrangements and fits photography to the available area without truncating copy. Turning off adaptive layout preserves a more fixed layout. Photography uses a centred fill crop, not recompression. The original source pages remain individual pages rather than silently merging sections. Unsupported glyphs or overlong copy still produce an explicit error; approved Inter font assets have not been supplied, so Helvetica-compatible PDF metrics are retained.

Export remains review-only; guide rates and allowances are not approved operational prices. No automatic publication, email, signature, booking or billing integration is activated.

Run bun run lint, bun run build, and bun run scripts/verifySalesBrochure.ts, along with the existing repository checks.
