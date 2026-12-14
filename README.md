# Screw Your Slop / Fresco Forum — review copy

Student creative commons built with Next.js App Router, Tailwind and Supabase.
This is a separate, source-only refactor of the uploaded project. No database or deployment was changed.

## Run locally (existing Supabase project)
1. Extract into a **new folder**. Do not overwrite your original repository.
2. Copy your own local `.env.local` into this folder (only the public Supabase URL and anon key are required by this copy). Never commit it. Rotate the exposed service-role key if it was real; this copy no longer references it.
3. Run `npm ci` and `npm run dev`. Visit http://localhost:3000.
4. If you want to merge changes into your Git project, compare the folders and copy the desired files into your existing repository (keep its .git).
5. For a fresh database only: use `supabase/schema.sql`, `functions.sql`, `policies.sql`, `storage.sql` in that order. Do not rerun the schema against an existing database.

## Changes
- All activity, Studio and Commons tabs; image-first Studio cards, same routes/categories/branding.
- Shared server-side post projection and batched vote lookup across feed, search and profiles; includes missing author IDs.
- Server-rendered post cards and post detail; client code limited to actions and comment interaction. No initial browser-to-server-action fetch waterfall on the detail route.
- One shared media component displays MP4 correctly and uses lazy loading in listings.
- Shared voting controls, persisted current votes, error feedback, enabled comment votes, router refresh rather than full-page reload.
- Removed unused git npm dependency, duplicated tutorial, old codebase analysis, build log, unused admin client, unused styles and accidental directories.
- Limited listing size to 30 and detail comments to latest 100. Pagination still needs implementing.
- Server Actions body size raised to 30 MB for local/self-hosted development. A hosting platform may have a lower request limit; large files need direct secure Storage uploads.

## Important before deployment
The supplied database files have significant authorization gaps. Review `supabase/review/hardening-draft.sql` with a staging Supabase copy before using it. It is a **draft**, not an executed or verified migration. It narrows sensitive writes and fixes comment counts but is not a complete security audit. Existing RLS policies allow profile role changes, user approval of their own pending posts, and direct manipulation of scores. A public Storage bucket can expose pending post media by URL. Student email verification and admission need to be properly enforced; current signup allows non-school addresses. Decide if reading should be public or restricted to members.

No new schema is required for the new UI. Workshop, study hall, project revisions, collaboration and structured feedback are suggested next features, not implemented.

## Verification
All authored JavaScript/JSX parsed with the supplied Next.js Babel parser; imports and ZIP contents checked. A production build and live Supabase tests could not be completed in this environment: the archive contained Windows-specific dependencies, and offline npm installation lacked uncached packages. The supplied Next.js version was retained; audit and update dependencies before deployment. No credentials, .git, node_modules or .next included.

## Smoke test on your computer
- Feed, Studio, Commons, category filters; explore/search (including punctuation), mobile navigation and profile pages.
- Create text, image and MP4 posts; confirm pending moderation message.
- Sign in, vote, revisit the page, switch and clear votes, comment and vote on comments.
- Check author-only removal; report a post; moderator queue and pending post approval. Test student vs moderator roles against a staging DB.
- Edit profile and upload avatar/banner. Test actual hosting file-size limits.
