<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Screens live in `src/components/screens/*`; route files under `src/routes/_authenticated/` only load data (queryOptions in `src/lib/queries.ts`) and render the screen — keeps routes thin and screens reusable.
- Seat counts and tickets change only through the `comprar_passagem` / `simular_passo` database functions; passengers have no table write access; operators write vessels/trips only via RLS scoped by user_roles.operator_id, admins via has_role — prevents overselling and tampering.
- Leaflet map is lazy-loaded inside the screen (`React.lazy`) — Leaflet touches `window` at import and breaks SSR.
- All date/time formatting goes through `src/lib/format.ts` with the America/Belem time zone — users and trips are in Belém regardless of device zone.
