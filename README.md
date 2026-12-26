# Football Reforged

Watch. Predict. Compete. Reforge.

An independent portfolio project by Mark Otinga. The responsive React homepage uses TypeScript, Vite, Tailwind CSS, Barlow Condensed and DM Sans.

## Local development

Use Node 24 and run `npm ci` followed by `npm run dev`. The homepage works without credentials. With the server on localhost port 5173 and Microsoft Edge installed, run `node tests/home.mjs` to check navigation, score drafts and standings at five viewport widths.

Run `npm run build` to type-check and generate the Netlify output in `dist`.

## Demo boundaries

The fixture list shows fictional clubs playing tomorrow in Nairobi time. Picks, results and rankings are illustrative. Drafts survive closing the account prompt but disappear on refresh. Demo fixtures never write to Supabase.

The starter sign-up and sign-in calls require a Supabase URL and public anonymous key in `.env.local` as shown in `.env.example`. Leave these unset for the offline demo. Never expose privileged keys in Vite.

Phase 2 covers account setup, session handling, password recovery, profiles and access controls. The starter SQL is incomplete. Before enabling prediction writes, add fixture references, server-enforced deadlines and policy tests. Scoring and rankings still require server implementation.

## Artwork

Original Football Reforged mascot supplied by the project owner. [Stadium photograph on Unsplash](https://images.unsplash.com/photo-1522778119026-d647f0596c20).

