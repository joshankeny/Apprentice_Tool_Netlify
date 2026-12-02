# Tacoma Power Apprentice Tool Training

[Open the training app](https://apprentice-tool.vercel.app/login)

Apprentices practice tool identification with **Flashcards**, **Comprehensive Quiz**, **Tool Family Quiz**, and **Scenario Quiz**. **Home** shows personal training stats and the leaderboard. **Profile** contains password, leaderboard visibility, appearance, and trade preferences. When a learner turns on **Only show tools for my trade**, training uses tools assigned to their trade plus General tools.

The production app runs on Vercel. The Next.js app lives at the root of this GitHub repository. Supabase holds accounts, the catalog, tool photos, and training history.

## Admin quick start

Sign in with an active admin account and open **Admin** in the top menu. Routine work happens in the app.

| Admin page | What you can do |
| --- | --- |
| **Manage Tools** | Search the catalog, add tools to existing active families, edit tool details and trade eligibility, and upload or replace photos. |
| **Manage Tool Families** | Add or rename a family and choose its tools. Selecting a tool replaces its previous family. Clearing a current member leaves it unassigned. |
| **Manage Scenarios** | Add or edit a use case, select all accepted tools, and publish or archive the scenario. |
| **Manage Users** | Search by name or email, filter by account status, create learners, update display names, manage access, reset passwords, and promote admins. |
| **View Learner Progress** | Filter by learner name, trade, or status. Review last sign-in, last attempt, quiz accuracy, quiz attempts, flashcard reviews, and mastery by trade and overall. **Export CSV** exports the filtered rows. The page shows Pacific Time and the CSV uses UTC. |

### Onboard a learner

1. Open **Admin → Manage Users → Create User**. Enter the learner's display name, work email, and trade.
2. After creating the account, select **View Welcome Message → Copy Message** before leaving the page or hiding the password.
3. Share the message directly with the learner through an approved private channel. The message includes the sign-in link, work email, temporary password, and instructions for **Profile → Change Password**.

### Manage access and passwords

- **Set Temporary Password** immediately replaces an active learner's password. Copy it while it is visible and share it privately. It stays valid until changed.
- **Send Password Reset** uses Supabase recovery email. Use it when recovery email delivery is configured and tested.
- **Promote to Admin** grants full app admin access to an active learner. They can refresh the app to see the Admin menu.
- To revoke access and preserve training history, set **Account status** to **Inactive** and select **Save**.
- **Delete User** permanently removes another account and its training history after confirmation. Use **Inactive** for routine offboarding. If deletion is blocked because the account owns Storage files, the Supabase maintainer needs to reassign those files first.

### Publish training content

- **Tools** accept JPEG, PNG, WebP, or GIF photos up to 4 MB. Use **Draft** while preparing content, **Published** when it is ready for training, and **Archived** to remove it from future training while retaining past attempts. Set all trade fields to **Unset** for a General tool, or select **Yes** for each applicable trade.
- **Scenarios** need at least one published tool among their accepted answers before publishing. A scenario also needs enough eligible tools to build incorrect answer choices.
- **Tool Family Quiz** needs four eligible published tools with photos in the same family. Check the learner's trade filter if a family is missing.

## Handoff checklist

- Promote the incoming app admin and have them sign in to confirm they can open all five Admin pages. Review account creation, password reset, and the Learner Progress export together using a designated test learner.
- Have the incoming technical maintainer confirm access to this GitHub repository, the [Vercel project](https://vercel.com/joshankeny/apprentice-tool), and the existing Supabase project. Record the project owner and backup contact in your internal handoff notes.
- Confirm who handles production deployments, Supabase migrations, Storage issues, and account recovery for admins.

## Technical maintenance

### Local development

Use Node.js 22 or newer. Copy [`.env.example`](.env.example) to `.env.local` and fill in the values for the development Supabase project.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public client key for the same project |
| `SUPABASE_SECRET_KEY` | Server-only key for **Create User** and **Set Temporary Password**. Set it as a sensitive variable in Vercel. |

```bash
npm ci
npm run dev
```

Open [localhost:3000/login](http://localhost:3000/login). Run `npm run typecheck` and `npm run build` before releasing changes.

For a fresh development database, apply the [Supabase migrations](supabase/migrations) in filename order. [`supabase/seed.sql`](supabase/seed.sql) adds sample tool families. Create a test user in Supabase Auth and set that user's `public.profiles.role` to `admin` to bootstrap the first admin.

### Production updates

Keep Vercel pointed at the existing production Supabase project so accounts, catalog content, photos, and training history carry forward. Use the repository root for the Vercel build. Apply any required pending Supabase migrations before deploying code that uses them. Confirm which migrations are already applied first, especially if earlier versions were installed through the SQL Editor.

| Symptom | What to check |
| --- | --- |
| **Admin** menu is missing | Confirm that the signed-in account is active and has the `admin` role. Refresh after promotion. |
| **Delete User** is available only for accounts without training history, or is missing for other accounts | Confirm Vercel is running the intended revision and the production database has [the current account-deletion migration](supabase/migrations/20261201_000008_admin_delete_users.sql). The control is unavailable on the signed-in admin's own row. |
| **Create User** or **Set Temporary Password** reports a missing key | Verify that `SUPABASE_SECRET_KEY` is configured for the correct Vercel environment and matches its Supabase project. Redeploy after changing it. |
| Tool family changes fail to save | Verify the [tool family management migration](supabase/migrations/20261202_000009_admin_tool_families.sql) is applied. |
| Learner Progress fails to load | Verify the [learner progress migration](supabase/migrations/20261124_000006_learner_progress.sql) is applied. |
| Leaderboard fails to load | Verify the [leaderboard migration](supabase/migrations/20261123_000003_leaderboard.sql) is applied. |

For admin-managed enrollment, keep the Supabase Email provider enabled and turn off **Allow new users to sign up**. If enabling recovery emails, configure delivery, allow `https://apprentice-tool.vercel.app/auth/reset-password` in Supabase Auth redirect URLs, and use `{{ .RedirectTo }}?token_hash={{ .TokenHash }}` as the reset link in the **Reset Password** template. For a preview, allow its exact reset URL as well. Verify delivery and sign-in with a designated test account.
