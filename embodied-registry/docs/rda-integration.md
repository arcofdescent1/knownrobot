# RDA integration review · January 2, 2027

Phase 30 adds an optional local report preview to Dataset and Compare results, including reopened pinned reports with dataset metadata. Inspect a repository, choose Import RDA report, then select the original JSON (schema 1.5, up to 16 MiB). The inspector parses only the fields needed for an aggregate preview. No RDA code runs on the server. Imports do not enter shared or saved reports.

The source declaration is optional. A matching declaration compares repository, full revision, episode ranges and frame totals. It cannot prove file identity or validate individual episode lengths against a remote Parquet file. A mismatched report stays visible for diagnosis with a warning. Re-import after leaving the result. Consult the original local report for metric evidence and explanations.

## Evidence examined

- [Luo Xi, Niu Su Tech (Hangzhou), on the full audit](https://huggingface.co/datasets/lerobot/pusht/discussions/9#6b35c4ca6a166d4c5911c7cd) and [the release comparison](https://huggingface.co/datasets/lerobot/pusht/discussions/9#6b38970fd52974d787a06877). The 206 PASS count is externally reported. KnownRobot repeated the boundary cases only.
- [RDA](https://github.com/liesliy/rda) at [d9c59b6](https://github.com/liesliy/rda/tree/d9c59b6ff9f80128963404c3c55b325c0ab0bbda). Reviewed the [serializer](https://github.com/liesliy/rda/blob/d9c59b6ff9f80128963404c3c55b325c0ab0bbda/rda/report/json_report.py) and parsed the [sample](https://github.com/liesliy/rda/blob/d9c59b6ff9f80128963404c3c55b325c0ab0bbda/docs/examples/audit/reports/pusht_0.12.7_report.json). Schema 1.5, tool 0.12.7, three episodes, three PASS. No dataset commit in the dataset object. This fixture cannot substantiate 206 episodes.
- [Schema question sent upstream](https://huggingface.co/datasets/lerobot/pusht/discussions/9#6b38ef63cd2b403a8b2f86c4). Confirm the recommended interchange format before shipping a parser.

## Acceptance criteria and future sharing safeguards

1. Let the user run RDA locally against their original files. Limit input size before parsing. Accept explicitly supported report_schema_version values and display tool_version separately. A report is a user assertion until reviewed.
2. Require a separate public repository ID, immutable revision and coverage declaration. Compare unique episode indices and frame counts with pinned metadata. Treat missing binding as unverified. Mark subsets partial even when every included episode passes.
3. Recompute PASS, REVIEW, EXCLUDE and UNVERIFIABLE counts from episodes. Reject inconsistent totals, duplicate IDs and unsupported verdicts. Show audit_effective and skipped_by_missing_dep prominently. Never convert missing checks to passes.
4. Preview aggregate counts locally. Exclude dataset.path, tasks, descriptions, free text and identifiers from analytics and public records. Require explicit review before sharing a summary and public evidence URL.
5. Test the three-episode example against a 206-episode manifest, mismatched revisions, skipped checks, empty input and altered verdict counts. Never grant an independent reproduction badge from an uploaded report alone.
