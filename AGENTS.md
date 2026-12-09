<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Account provisioning uses admin-only server functions that create confirmed accounts with a generated temporary password and `app_metadata.must_change_password` (server-only flag, enforced by the `_authenticated` guard and cleared only by `changeTemporaryPassword`), with `has_role` verified through the caller's authenticated client before loading the privileged client; public signup stays disabled to prevent self-provisioning.
- Administration rights are keyed by immutable auth user UUID in `user_roles`, never by email or editable profile fields, so identity changes preserve access.
- Invitation and recovery links return to the public password-setting page; validate the resulting user session even if Auth already consumed the hash, and let Auth enforce recovery/password-change rules.
- Unit dashboards use authenticated server functions and RLS-backed unit assignments; branch configuration is separate from member data so responsible users cannot access unassigned units.
- Cockpit aggregates use the authenticated SECURITY INVOKER snapshot RPC; inaccessible metrics return null, totals remain exact in PostgreSQL, and mutations invalidate the cockpit query to avoid stale statistics.
- Branch card settings are edited by administrators through the settings UI; display names never grant permissions, and existing unit codes remain stable for member and activity compatibility.
- Cockpit shortcuts use validated unit/action search parameters; creation dialogs open only after the existing unit server response confirms write access, while future modules stay disabled rather than linking to invented screens.
- Public content tables use `visible` + `deleted_at` (soft delete); public reads filter both, editors manage everything from the private content page, and `purge_corbeille()` hard-deletes after 30 days — so nothing is lost by a single click.
- SSI operations use authenticated server functions and the shared `can_access_ssi()` RLS capability; Maîtrise access requires a separate protected habilitation, while technical administrators manage permissions without automatically reading social cases.
- Private navigation lives in a shared root shell selected by matched authenticated layout; keep the managed auth guard unchanged and derive menu visibility from authenticated role, unit and SSI capabilities.
- Store public group contact settings separately from donation configuration; global settings writes require the existing admin role in both server functions and RLS, without inventing a new super-admin role or widening existing permissions.
- SSI evidence lives in a private bucket with authenticated RLS and short-lived signed links; campaign limits and Ramadan-to-Eid provenance are enforced by database triggers to prevent client bypasses.
- Public SSI intake uses same-origin multipart POST with an HttpOnly double-submit token, persistent rate limiting, bounded file validation, and a service-role-only RPC that rechecks campaign dates; responses never return dossier fields or evidence URLs.
- Public media signing must verify every requested path against anonymous RLS-visible, non-deleted publications before loading the privileged signer; direct storage access remains owner/editor-scoped so draft images cannot be downloaded by visitors.
- Internal notifications use PostgreSQL event triggers, admin-managed alert templates, role/capability-scoped RLS and per-user read rows; personal inboxes never inherit the administrator's management visibility, and SSI alerts recheck current habilitation.
