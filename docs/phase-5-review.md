# Phase 5 review · December 28, 2026

Known Robot Editorial owns the weekly review. Compare the latest complete seven days with the previous seven in Search Console, recording clicks, impressions and position by query and exact landing page. Treat the following as search hypotheses from practitioner questions, without assuming volume.

| Query family | Page under /field-notes/ | Evidence |
| --- | --- | --- |
| LeRobot action_is_pad missing, delta_timestamps future frames, pad.time.action | lerobot-action-is-pad | [Question 2794](https://github.com/huggingface/lerobot/issues/2794) and six assertions across two readers |
| SO-101 missing front camera, SO-100 wrist | so100-so101-camera-port | [Camera example](https://discuss.huggingface.co/t/194817) |
| FetchReach-v4 success, zero action baseline | fetchreach-feedback-control | [40 paired rollout rows](fetch-reach-pairs.csv) |

Track [tester replies](https://huggingface.co/spaces/arcofdescent/knownrobot-lerobot-compatibility/discussions/1) and forum feedback separately from anonymous runs. Count distinct volunteers with completed checks toward five. Our own posts and upstream PRs 5577 and 5917 are outreach. Count citations only after independent verification.

## Measurement

Run node embodied-registry/tests/consent-journey.cjs with playwright-core available and Chrome installed. This sends tagged production QA. The December 28 run had two manual pageviews and one validator start and success in the same session, four HTTP 204 responses and no analytics requests after decline. The entry_path event parameter is registered as KnownRobot entry path. Standard reporting remains open.

Recheck GA4 property 559346711 after processing. Filter to web_validator_start and use KnownRobot entry path, session source / medium and session campaign. Look for /lerobot-dataset-version-compatibility, knownrobot_qa / referral and phase5_check together. Exclude that source from acquisition. Do not count a collector response or Realtime event alone as a processed conversion.

Compare against public.traffic_counts grouped by day, landing, channel and event excluding qa. Flag the single December 28 Hugging Face visit and successful run already seen before outreach as probable demo QA. Preserve the raw totals. Reconcile verified signups and first saves with operator_validator_funnel for the same UTC period. Aggregate counters cannot identify individual testers.
