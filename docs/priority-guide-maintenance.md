# KnownRobot priority page maintenance

The November 30, 2026 review covers editorial evidence and page metadata. Owners are project roles. Known Robot Editorial owns published guidance and curated collections, Registry Maintenance owns registry records and navigation, and Validator Maintenance owns the web validator and its examples.

| Priority page | Owner | Next review | What to check |
| --- | --- | --- | --- |
| [`/`](https://knownrobot.com/) | Registry Maintenance | 2027-02-28 | Evidence discovery and links into the registry |
| [`/validator`](https://knownrobot.com/validator) | Validator Maintenance | 2027-02-28 | Sample input, report interpretation, and scope |
| [`/lerobot-dataset-version-compatibility`](https://knownrobot.com/lerobot-dataset-version-compatibility) | Known Robot Editorial | 2027-02-28 | Version mismatch example and upstream format references |
| [`/collections/pusht-policy-and-dataset`](https://knownrobot.com/collections/pusht-policy-and-dataset) | Known Robot Editorial | 2027-02-28 | Pinned ACT comparison and unresolved dataset training revision |
| [`/artifacts/huggingface-lerobot-pusht-image`](https://knownrobot.com/artifacts/huggingface-lerobot-pusht-image) | Registry Maintenance | 2027-02-28 | Upstream dataset identity and pinned provenance |
| [`/field-notes/before-you-load-an-act-checkpoint-on-an-so-101`](https://knownrobot.com/field-notes/before-you-load-an-act-checkpoint-on-an-so-101) | Known Robot Editorial | 2027-02-28 | Pinned ACT checkpoint, dataset, and hardware comparison |
| [`/field-notes/so-101-act-camera-names-and-viewpoints`](https://knownrobot.com/field-notes/so-101-act-camera-names-and-viewpoints) | Known Robot Editorial | 2027-02-28 | Camera checks and labeled hypothetical example |
| [`/field-notes/so-101-act-six-action-values`](https://knownrobot.com/field-notes/so-101-act-six-action-values) | Known Robot Editorial | 2027-02-28 | Action shape and order checks with labeled hypothetical example |
| [`/field-notes/so-101-act-blocked-before-first-trial`](https://knownrobot.com/field-notes/so-101-act-blocked-before-first-trial) | Known Robot Editorial | 2027-02-28 | Pretrial blocker reporting and evidence limits |
| [`/collections/base-policies-needing-evidence`](https://knownrobot.com/collections/base-policies-needing-evidence) | Known Robot Editorial | 2027-02-28 | Collection inclusion criteria and evidence workflow |
| [`/field-notes/what-the-validator-cannot-infer`](https://knownrobot.com/field-notes/what-the-validator-cannot-infer) | Known Robot Editorial | 2027-02-28 | Validator limits and follow-up checks |
| [`/field-notes/pusht-act-policy-dataset-feature-map`](https://knownrobot.com/field-notes/pusht-act-policy-dataset-feature-map) | Known Robot Editorial | 2027-02-28 | Pinned policy-to-dataset feature mapping |
| [`/field-notes/diffusion-pusht-missing-policy-preprocessor`](https://knownrobot.com/field-notes/diffusion-pusht-missing-policy-preprocessor) | Known Robot Editorial | 2027-02-28 | Pinned migration revisions and documented preprocessing blocker |

At each review, check pinned references and linked examples, confirm evidence labels and stated limitations, and verify that the next action works. Review sooner if an upstream change affects a documented result. Run `node embodied-registry/tests/priority-structured-data.cjs` after changing page metadata or a priority template.
