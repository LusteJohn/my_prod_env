# Our scrapbook
Needs Node.js 20 or newer.

    npm install
    npm run dev

Open the address it prints. To deploy, import the folder into Vercel (framework: Vite).

## Supabase setup

1. Copy the project URL and anon/publishable key from your Supabase project's API settings into `.env`:

       VITE_SUPABASE_URL=https://your-project.supabase.co
       VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key

   `.env` is ignored by Git. `.env.example` shows the required variable names.
2. Create the `pages` table and bucket using your SQL. Then run [`supabase/owner-readonly-policies.sql`](./supabase/owner-readonly-policies.sql) in the Supabase SQL Editor. It leaves page/photo reads available to signed-in users, but restricts page edits/deletes and photo changes to the account that owns them.
3. Run `npm run dev`, then sign in or create an account in the app. Page edits are saved to the `pages` table; photos are uploaded to the bucket.
4. For Vercel, add both variables in **Project Settings → Environment Variables** for each deployment environment, then redeploy. Vite's `VITE_` variables are included in browser code, so use only the Supabase anon/publishable key here—never a service-role key.

The read policies intentionally let any signed-in account view all saved pages/photos. The app marks pages from other accounts as view-only; database policies enforce the same restriction independently of the UI.
