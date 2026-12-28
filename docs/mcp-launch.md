# KnownRobot MCP launch · 2026-12-28

The [official registry record](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.arcofdescent1%2Fknownrobot/versions/latest) is active. [Publishing run](https://github.com/arcofdescent1/knownrobot/actions/runs/52373703740). Update the manifest version before publishing a changed release. The main branch workflow uses GitHub OIDC.

## Distribution

- [PulseMCP](https://www.pulsemcp.com/submit) accepted the [domain catalog](https://knownrobot.com/.well-known/ai-catalog.json) for processing. Check the live listing before counting it.
- [MCP.Directory](https://mcp.directory/submit) acknowledged the GitHub repository submission for review.
- [Hugging Face release discussion](https://huggingface.co/spaces/arcofdescent/knownrobot-lerobot-compatibility/discussions/2) and [KnownRobot Facebook post](https://www.facebook.com/permalink.php?story_fbid=pfbid0Z7pSRDjaxxpnZ9FTP34CSd6XFgbATHDkJY6BGGHZQUWNLjZU1Gy5QPpBNen3SSRTl&id=61596270455692) link to the interactive demo. These are first-party announcements.

## Verification

From embodied-registry, run npm run test:mcp and node tests/mcp-demo-live.cjs with Chrome and playwright-core available. Both label requests as QA. Run node tests/community-signup.cjs for local operator and account separation tests.

Check [MCP adoption](https://knownrobot.com/operator/mcp) for the rolling 28 UTC dates. Count calls only after tool dispatch. Input schema failures, transport failures and discovery requests do not reach the counter. Collection runs after responses and can miss writes. Client, demo and QA labels are unverified. Opt-in UUIDs count installations seen on separate successful dates. Never infer a count of people from anonymous traffic.

Use guide referral clicks as leads only. Compare actual contribution totals separately at [Community health](https://knownrobot.com/operator/community). No request arguments, IP addresses or raw installation UUIDs are persisted in the adoption tables.
