# Validator signup funnel

The web validator runs without an account. Saving requires a verified account. When a visitor chooses to save, the browser holds the signed report for up to 14 days. After signup verification or login in the same browser profile, KnownRobot saves the original report and opens it under Saved validator checks. Saved reports are private to the account and available from its dashboard. The browser removes the pending copy after a successful save.

## Weekly measurement

Use GA4 property KnownRobot and web stream `G-VX8E3S5LCB`. For each completed window, report sessions and event counts by **Landing page** and **Session source / medium**, filtering to Organic Search for the SEO view. Use **Event name** to count `web_validator_start`, `signup_start`, `signup_verified`, and `validator_first_saved`. Signup starts are form submissions and can include retries. A first save is counted once per account. Verification is attributed to the session in which the email link is opened. Use a separate tagged QA session for the collection check and exclude it from organic reporting.

Use the bearer-protected `/api/internal/marketing-metrics` response as the Supabase baseline. Its `validator_funnel` block uses the previous 28 completed UTC days, start inclusive and end exclusive, and omits configured measurement exclusions. Align reporting dates or document the GA4 property timezone difference. Compare GA4 verified signups with `accounts_verified`; use `created_cohort_verified` and `created_cohort_first_saved` to see how many accounts created in that window reached each step by its end. Supabase counts all eligible accounts without marketing attribution. Consent, blockers, verification in a later session, OAuth, repeat submissions, and GA4 processing can all produce gaps. Unavailable GA4 counts should be recorded as unavailable.

## Initial check

For November 2 through November 29, 2026 UTC, Supabase returned zero eligible accounts created and zero verified. The KnownRobot GA4 stream showed no data received in the previous 48 hours on November 30. The stream measurement ID matched the site, and its internal-traffic exclusion was in Testing mode. Processed landing-page attribution remains open.

[GA4 landing page report](https://support.google.com/analytics/answer/12931766)
