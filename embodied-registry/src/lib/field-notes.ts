import { troubleshooting } from "./troubleshooting";
export type FieldNote = {
  slug: string;
  number: string;
  title: string;
  summary: string;
  published: string;
  datePublished: string;
  revision?: {date:string; label:string; version:string};
  readTime: string;
  label?: string;
  byline?: string;
  cta?: { prompt: string; label: string; href: string };
  primaryAction?: { label: string; href: string };
  related?: { label: string; href: string }[];
  sections: { heading: string; paragraphs: string[]; bullets?: string[]; command?: string }[];
  sources: { label: string; href: string }[];
};

const actCompanion = {
  published: "November 30, 2026",
  datePublished: "2026-11-30",
  readTime: "2 min",
  byline: "Known Robot Editorial",
  label: "ACT COMPATIBILITY GUIDE",
  sources: [
    { label: "The worked ACT compatibility check", href: "/field-notes/before-you-load-an-act-checkpoint-on-an-so-101" },
    { label: "Pinned metadata assessment and manifest", href: "/assessments/abdul004-so101-act-policy-v5-c14c7f4" },
  ],
};

const evidence = "https://github.com/arcofdescent1/knownrobot/blob/bd8c7047f764fe90c9a33310acae37c159f1022b/";
const reader = "https://github.com/huggingface/lerobot/blob/";
const measured = {
  published:"December 28, 2026", datePublished:"2026-12-28", readTime:"3 min", byline:"Known Robot Editorial",
};

export const fieldNotes: FieldNote[] = [
  {
    slug:"so101-lerobot-serial-port",number:"30",label:"LINUX · SO-101 TROUBLESHOOTING",
    published:"December 30, 2026",datePublished:"2026-12-30",readTime:"2 min",byline:"Known Robot Editorial",
    title:"LeRobot finds the SO-101 port but setup cannot connect",
    summary:"Compare the device name from lerobot-find-port with the path passed to lerobot-setup-motors. Then use the first serial error to choose the next check.",
    sections:[
      {heading:"One extra slash changes the device",paragraphs:[
        "Worked example (hypothetical). Discovery prints /dev/ttyACM0, but setup uses /dev/tty/ACM0. The second path treats tty as a directory. Copy the detected name exactly. Your adapter may have a different number.",
        "Run these read-only checks in the same environment as setup. Replace the example path with yours. The first command requires pySerial. Keep serial numbers and device identifiers private."
      ],command:"python -m serial.tools.list_ports\nls -l -- /dev/ttyACM0\nid -nG"},
      {heading:"Find the first failed step",paragraphs:["A port listing shows what the environment can see. It does not establish that LeRobot can open the port or communicate with a motor."],
       bullets:["No such file — check the current name and whether the device is visible inside your VM or container.",
        "Permission denied — compare the device permissions with your active groups before changing access.",
        "Device busy — close duplicate clients you control, including serial monitors.",
        "Port opened but discovery failed — identify the correct leader or follower and follow the manufacturer’s setup procedure. A motor timeout alone does not show a path error."]},
      {heading:"Make the next reply useful",paragraphs:["Share a redacted report. Include the first exception, whether the paths matched and what changed. Omit identifiers, credentials and private paths. This guide checks strings and symptoms only. We have not tested a physical arm."],
       command:"Linux distribution / container or VM:\nLeRobot version and arm role:\nPaths match and device is listed: yes / no\nFirst exception and error number:\nOne change tried and observed result:"}
    ],
    cta:{prompt:"Still blocked or found a fix?",label:"Share a redacted setup report",href:"/discussions/new?board=hardware&note=so101-lerobot-serial-port"},
    sources:[{label:"LeRobot SO-101 setup and port discovery",href:"https://huggingface.co/docs/lerobot/en/so101"},{label:"pySerial port enumeration",href:"https://pyserial.readthedocs.io/en/latest/tools.html"}]
  },
  {
    ...measured, number:"29", slug:"lerobot-action-is-pad", label:"TESTED · READER FUNCTIONS",
    revision:{date:"2027-01-02",label:"January 2, 2027",version:"1.2"}, readTime:"5 min",
    title:"LeRobot action_is_pad or pad.time.action? Check your reader",
    summary:"LeRobot 0.6.0 and 0.7.1 both returned action_is_pad on PushT. At development commit 28f77e99, our synthetic reader check returned pad.time.action.",
    primaryAction:{label:"View the six cases and download results",href:"/reproductions/pusht-action-padding"},
    sections:[
      {heading:"Which key should you expect?",paragraphs:[
        "Start with the sample your reader returns. The dataset version alone cannot tell you which key to use. A Git checkout can differ from the package you installed from PyPI."
      ],bullets:[
        "PyPI releases 0.6.0 and 0.7.1 - Luo Xi, Niu Su Tech (Hangzhou), ran both releases on episode 0. Known Robot Editorial independently repeated all six cases per release. Both readers returned action_is_pad throughout.",
        "Development snapshots (tested by Known Robot Editorial) - Our synthetic test returned action_is_pad at aa2cdaef and pad.time.action at 28f77e99. These pins identify the code tested, not the first commit or release to change the key."
      ]},
      {heading:"Episode 0 in both releases",paragraphs:[
        "At anchor 159 the last two x values are both 164. Keep the first one. Only the second is padding. Dropping all repeated values would also discard valid observations whenever a real action stays constant.",
        "We used lerobot/pusht revision 7628202a2180972f291ba1bc6723834921e72c19. Episode 0 covers rows 0 through 160. Each window starts at its anchor and advances by 0.1 seconds. F means observed and T means padded. The x suffix gives the number of copies."
      ],command:"steps  anchor  action.x            action_is_pad\n    3     158  159 161 164         F F F\n    3     159  161 164 164         F F T\n    3     160  164 164 164         F T T\n   16     158  159 161 164 164x13  F F F Tx13\n   16     159  161 164 164x14      F F Tx14\n   16     160  164x16              F Tx15"},
      {heading:"Find the mask before training", paragraphs:[
        "When a script raises KeyError for action_is_pad, print the keys of one raw dataset sample. Both keys use True for padding. A missing mask is no reason to assume every target is valid.",
        "If neither appears, check that action is in delta_timestamps and inspect the sample before transforms or batching. Check the installed reader revision separately from the dataset format."
      ],command:'keys = [k for k in ("action_is_pad", "pad.time.action") if k in sample]\nif len(keys) != 1:\n    raise ValueError("Check action offsets and reader version")\nprint(sample[keys[0]])'},
      {heading:"Why does the last action repeat?",paragraphs:[
        "We ran the two pinned readers’ _get_query_indices and delta_window functions on a synthetic episode containing rows 10 through 13. Action offsets were 0, 1 and 2 frames. Both revisions gave these results."
      ],command:"anchor   rows          padded positions (1 = True)\n11       11  12  13    0  0  0\n12       12  13  13    0  0  1\n13       13  13  13    0  1  1"},
      {heading:"What Luo Xi found across 206 PushT episodes",paragraphs:[
        "Luo Xi, Niu Su Tech (Hangzhou), independently reproduced the synthetic example. At row 2 of a four-row episode, the action values were [112, 113, 113] and the mask was [False, False, True]. Only the last 113 was padding.",
        "Luo Xi then tested lerobot/pusht with LeRobot 0.6.0 across 25,650 frames. The windows started at the current frame and advanced in 0.1-second steps. These measurements come from Luo Xi's public report. We confirmed the rounded percentages from episode lengths. Our direct release runs covered the six episode 0 cases above."
      ],bullets:[
        "Three steps - 1.61% of sampled windows included padding. All 206 episodes had a repeated value in the final window.",
        "Sixteen steps - 12.05% of windows contained padding. Counting individual positions across all windows, 6.02% were padded. At the last frame, one observed action was followed by 15 padded copies."
      ]},
      {heading:"Why the stored data still passed",paragraphs:[
        "Luo Xi used RDA (robot-data-audit) to check for zero time intervals between stored Parquet timestamps within an episode. All 206 episodes passed the audit. The reader can still repeat the last available action when a requested offset goes beyond the episode.",
        "Use the mask to identify padded positions. Equal adjacent values alone cannot distinguish padding from two real actions with the same value."
      ]},
      {heading:"Load future images alongside actions", paragraphs:[
        "For eight actions starting now and eight future images plus the current image, use separate offsets in seconds. Substitute your camera key and dataset frame rate. Each stack gets its own mask. At the final frame, only the current sample is in bounds.",
        "This configuration illustrates the question in LeRobot #2794. Our test covered integer row selection and padding only. It did not decode video or evaluate a training loss."
      ],command:'delta_timestamps = {\n    "action": [i / fps for i in range(8)],\n    "observation.image": [i / fps for i in range(9)],\n}'},
      {heading:"Repeat the synthetic Git revision checks",paragraphs:["Download the linked test into the parent of a fresh LeRobot checkout. It extracts just the two functions from each Git revision. We used Python 3.14, CPU PyTorch 2.16.0 and NumPy 2.5.5. Reviewed by Known Robot Editorial on January 2, 2027."],
        command:"git clone --filter=blob:none https://github.com/huggingface/lerobot.git\ncd lerobot\ngit fetch origin aa2cdaeffedf0919f8a9e3ca26fa21d5fdbb3cea\ngit fetch origin 28f77e99b34ad1fd28c52a09a82aedcf83f4f430\npython ../check_lerobot_padding.py"}
    ],
    sources:[
      {label:"Reproduction record, run script and raw results",href:"/reproductions/pusht-action-padding"},
      {label:"Luo Xi - side-by-side execution and environment",href:"https://huggingface.co/datasets/lerobot/pusht/discussions/9#6b38970fd52974d787a06877"},
      {label:"Luo Xi, Niu Su Tech (Hangzhou) - dataset-wide measurements",href:"https://huggingface.co/datasets/lerobot/pusht/discussions/9#6b35c4ca6a166d4c5911c7cd"},
      {label:"RDA (robot-data-audit) repository",href:"https://github.com/liesliy/rda"},
      {label:"Download the reader test",href:evidence+"tools/check_lerobot_padding.py"},
      {label:"Earlier reader",href:reader+"aa2cdaeffedf0919f8a9e3ca26fa21d5fdbb3cea/src/lerobot/datasets/dataset_reader.py"},
      {label:"Later reader",href:reader+"28f77e99b34ad1fd28c52a09a82aedcf83f4f430/src/lerobot/datasets/dataset_reader.py#L296-L312"},
      {label:"Future frames question #2794",href:"https://github.com/huggingface/lerobot/issues/2794"}
    ],
    related:[{label:"Check the dataset version",href:"/lerobot-dataset-version-compatibility"},{label:"Why PushT sample counts differ",href:"/field-notes/pusht-video-frame-count"}],
    cta:{prompt:"Need the frame rate for your offsets?",href:"/validator?mode=dataset&example=act-pusht#web-validator-title",label:"Inspect PushT metadata"}
  },
  {
    ...measured, number:"28", slug:"fetchreach-feedback-control", label:"MEASURED · MUJOCO SIMULATION",
    title:"FetchReach-v4 with zero actions and feedback across 20 seeds",
    summary:"A simple feedback controller reached the goal in 20 of 20 simulations. Zero actions succeeded in none. Reproduce the paired runs and inspect each final distance.",
    sections:[
      {heading:"Start with a control that can fail",paragraphs:[
        "If every rollout succeeds, would doing nothing also pass? We reset FetchReach-v4 twice for each seed from 0 through 19. One run sent four zeros at every step. The other multiplied the remaining XYZ displacement by ten, clipped each axis to [−1, 1] and left the gripper command at zero.",
        "We used the simulator’s final is_success flag after 50 steps. Mean final distance was 144.47 mm with zero actions and 1.81 mm with feedback. A second execution reproduced all 40 CSV rows at six decimal places in metres."
      ]},
      {heading:"Inspect seed zero",paragraphs:[
        "Both runs began 159.443 mm from the target. The stationary command ended 153.259 mm away. Feedback ended 21.767 mm away and passed. The small drift in the control is why we record the final state even when the command is zero."
      ]},
      {heading:"Run the experiment",paragraphs:["Download the Python script from the sources. In a fresh Python 3.12 environment, run the following commands. Compare each seed and control against the linked CSV. If your results differ, first check the reset seed, step count and package versions."],
        command:"python -m pip install gymnasium==1.2.3 gymnasium-robotics==1.4.2 mujoco==3.6.0 numpy==2.2.6\npython fetch_reach_control.py > my-results.csv"},
      {heading:"What the score covers",paragraphs:["The controller reads the simulated goal and gripper position directly. The experiment tests a reaching loop without camera perception, grasping or a learned policy. It establishes no physical robot performance. Reviewed by Known Robot Editorial on December 28, 2026."]}
    ],
    sources:[{label:"FetchReach control script",href:evidence+"tools/fetch_reach_control.py"},{label:"All 40 results",href:evidence+"docs/fetch-reach-pairs.csv"},{label:"Simulation evaluation protocol",href:evidence+"docs/evaluation.md"}],
    related:[{label:"What an evaluation dataset proves",href:"/field-notes/what-a-lerobot-evaluation-dataset-proves"}],
    cta:{prompt:"Planning your own comparison?",href:"/validator",label:"Check the policy metadata first"}
  },
  ...troubleshooting,
  {
    slug: "pusht-act-policy-dataset-feature-map",
    number: "11",
    title: "LeRobot PushT dataset feature map for an ACT checkpoint",
    summary: "Start with lerobot/pusht for this ACT checkpoint. It stores observations as video. The related lerobot/pusht_image stores images. Both declare v3.0 and 10 FPS, while the checkpoint leaves its exact training revision unknown.",
    published: "November 30, 2026",
    datePublished: "2026-11-30",
    readTime: "3 min",
    byline: "Known Robot Editorial",
    label: "PINNED METADATA COMPARISON",
    sections: [
      {
        heading: "Which PushT dataset should I use?",
        paragraphs: [
          "For aadarshram/act_pusht, start with the pinned lerobot/pusht metadata linked below. The assessed checkpoint names that repository, and its images are stored as AV1 video. Choose lerobot/pusht_image as a separate candidate when you specifically need image-backed observations. Its shared feature names are a reason to compare decoded samples before substituting it.",
          "The checkpoint expects images in [3, 96, 96] channel-first order, plus two-value state and action vectors. Both datasets store images with dimensions [96, 96, 3]. Check what your loader delivers after decoding and preprocessing.",
        ],
      },
      {
        heading: "Compare the feature keys and axis order",
        paragraphs: [
          "The checkpoint expects observation.image, observation.state, and action. Both dataset metadata files declare those keys. They also agree on the state and action shapes of [2], with channels labeled motor_0 and motor_1.",
        ],
        bullets: [
          "observation.image — confirm the decoded sample’s channel order and value range at the model boundary. Compare the video-backed and image-backed sample paths if you’re evaluating a substitution.",
          "State and action — matching lengths and channel labels leave units, scaling, and action semantics to verify. The checkpoint declares mean/std normalization for visual, state, and action features. Record which statistics the actual processors use.",
        ],
      },
      {
        heading: "Record what you can reproduce",
        paragraphs: [
          "Save separate revisions for the checkpoint, the dataset you actually load, and the code that converts its features. The dataset's 10 FPS describes its metadata. Establish the evaluation control rate from the runtime or protocol.",
          "This comparison used metadata only. It leaves dataset equivalence, the original training revision, and measured rollout performance unresolved.",
        ],
      },
    ],
    primaryAction: { label: "Compare the pinned policy and dataset →", href: "/validator?mode=compare&example=act-pusht#web-validator-title" },
    sources: [
      { label: "ACT PushT assessment and manifest", href: "/assessments/aadarshram-act-pusht-6d403b1" },
      { label: "Pinned ACT policy configuration", href: "https://huggingface.co/aadarshram/act_pusht/blob/6d403b142934aaef61fc07f5eec1515c4325751f/config.json" },
      { label: "Pinned lerobot/pusht dataset metadata", href: "https://huggingface.co/datasets/lerobot/pusht/blob/7628202a2180972f291ba1bc6723834921e72c19/meta/info.json" },
      { label: "Pinned lerobot/pusht_image dataset metadata", href: "https://huggingface.co/datasets/lerobot/pusht_image/blob/1b84c4882e2ab57ccfa3135e4becec6448a32f22/meta/info.json" },
      { label: "PushT policy and dataset collection", href: "/collections/pusht-policy-and-dataset" },
    ],
  },
  {
    slug: "diffusion-pusht-missing-policy-preprocessor",
    number: "12",
    title: "Missing policy_preprocessor.json when evaluating Diffusion PushT",
    summary: "A reported LeRobot evaluation blocker and the exact Hub revisions before and after the processor migration.",
    published: "November 30, 2026",
    datePublished: "2026-11-30",
    readTime: "3 min",
    byline: "Known Robot Editorial",
    label: "UPSTREAM BLOCKER · FILE INVENTORY VERIFIED",
    sections: [
      {
        heading: "The reported evaluation stopped at processor loading",
        paragraphs: [
          "In LeRobot issue #4047, ravediamond reported a FileNotFoundError for policy_preprocessor.json when evaluating lerobot/diffusion_pusht on LeRobot 0.6.1. The issue report used a repository name and did not specify the exact model commit. Known Robot checked the Hub file inventories below. We did not reproduce the evaluation or measure task success.",
        ],
      },
      {
        heading: "Two revisions give different answers",
        bullets: [
          "84a7c23178445c6bbf7e1a884ff497017910f653 — the pre-migration file inventory lacks policy_preprocessor.json and policy_postprocessor.json.",
          "046fc281b07dcb97b191aaf3d48b457347f3dabe — the migration commit contains both processor JSON files and separate normalizer and unnormalizer state files.",
        ],
        paragraphs: [
          "If a project pins the older revision, the upstream update leaves that pin unchanged. If a project chooses the migrated revision, record that change and check the processor references before starting a counted evaluation.",
        ],
      },
      {
        heading: "Turn the failure into a useful record",
        paragraphs: [
          "Capture the repository and full commit, installed LeRobot version, first missing file or diagnostic, and whether any trials started. If the loader stopped before the first trial, record zero trials started and leave success unmeasured. A later execution should preserve the migrated revision and its processor artifacts alongside the results.",
        ],
      },
    ],
    cta: { prompt: "Recording a new preflight blocker?", label: "Use the blocked-rollout template →", href: "/field-notes/so-101-act-blocked-before-first-trial" },
    sources: [
      { label: "Original LeRobot report and maintainer discussion", href: "https://github.com/huggingface/lerobot/issues/4047" },
      { label: "Pre-migration Diffusion PushT file inventory", href: "https://huggingface.co/lerobot/diffusion_pusht/tree/84a7c23178445c6bbf7e1a884ff497017910f653" },
      { label: "Migrated Diffusion PushT file inventory", href: "https://huggingface.co/lerobot/diffusion_pusht/tree/046fc281b07dcb97b191aaf3d48b457347f3dabe" },
      { label: "Upstream Hub migration change", href: "https://huggingface.co/lerobot/diffusion_pusht/discussions/4" },
    ],
  },
  {
    ...actCompanion,
    slug: "so-101-act-camera-names-and-viewpoints",
    number: "08",
    title: "Your wrist camera is named Wrist. Is it looking from the wrist?",
    summary: "A preflight check for camera keys, physical viewpoints, and image preprocessing on an SO-101.",
    cta: {
      prompt: "Once both camera feeds are accounted for, check what the policy’s outputs mean.",
      label: "Map the six action values →",
      href: "/field-notes/so-101-act-six-action-values",
    },
    sections: [
      {
        heading: "Check the name and the picture",
        paragraphs: [
          "The ball-in-cup checkpoint in our worked assessment expects observation.images.overhead and observation.images.wrist. Both have shape [3, 480, 640]. That tells you what to compare at the policy interface. A tensor has no idea where you taped the camera.",
          "Hypothetical example — Your adapter calls a top-down camera front. Its name differs from overhead, but the viewpoint may match. If front is mounted at table height, changing the name leaves the viewpoint mismatch in place.",
        ],
      },
      {
        heading: "Make a two-frame preflight record",
        paragraphs: ["With the arm stationary, save a frame from each feed as it reaches the policy interface. Record the source device, feature key, physical mount, and any rotation, crop, resize, or channel conversion."],
        bullets: [
          "Compare where the gripper, object, and target appear against upstream reference frames if available.",
          "Verify which device supplies each feature key after preprocessing. Identical tensor shapes can hide swapped feeds.",
          "Record the result for each camera as a key mismatch, a viewpoint mismatch, a documented match, or an open question. If reference views are missing, leave the viewpoint comparison open.",
        ],
      },
    ],
  },
  {
    ...actCompanion,
    slug: "so-101-act-six-action-values",
    number: "09",
    title: "Six action values walk into a robot",
    summary: "How to turn a matching action shape into a reviewable mapping for an SO-101.",
    cta: {
      prompt: "If you can’t trace one of the six values to a local control channel, record where the check stopped.",
      label: "Use the blocked-rollout template →",
      href: "/field-notes/so-101-act-blocked-before-first-trial",
    },
    sections: [
      {
        heading: "Write the labels in the margins",
        paragraphs: [
          "The assessed ACT manifest records action as a vector with shape [6]. For each position, find the actuator or control channel, units or normalized scale, and whether the value represents an absolute target or a change. Check the state mapping separately.",
          "Hypothetical example — A six-value source puts the gripper in slot 5, counting from zero. A local adapter puts it in slot 4. The shape check passes. The two adapters have agreed on arithmetic and very little else.",
        ],
      },
      {
        heading: "Trace the mapping without sending a command",
        paragraphs: ["Make six rows numbered 0–5. For each row, record the source feature or processor evidence, the local channel, and the interpretation after postprocessing."],
        bullets: [
          "Start with the pinned dataset feature schema and policy postprocessor. Cite the revision and file behind each mapping. The assessed manifest names the dataset, while leaving its revision and schema unset.",
          "Compare the source mapping with the adapter’s configuration or implementation. Record any conversion and where it occurs.",
          "Keep unresolved rows marked unknown. A table with one honest blank is more useful than a complete table built on a guess.",
        ],
      },
    ],
  },
  {
    ...actCompanion,
    slug: "so-101-act-blocked-before-first-trial",
    number: "10",
    title: "The rollout that never rolled",
    summary: "A short template for reporting a preflight blocker without turning it into a trial outcome.",
    related: [
      { label: "See the documented Diffusion PushT processor-loading blocker", href: "/field-notes/diffusion-pusht-missing-policy-preprocessor" },
    ],
    cta: {
      prompt: "Have a real preflight blocker with a pinned checkpoint and a shareable log or configuration?",
      label: "Share the evidence →",
      href: "/participate",
    },
    sections: [
      {
        heading: "Document where you stopped",
        paragraphs: [
          "A blocked preflight can save the next team an afternoon. Pin the checkpoint and adapter revisions, describe the setup, and record the first decisive blocker with the expected and observed values. Include the relevant log excerpt or configuration snippet when it can be shared.",
          "Hypothetical example — The pinned ball-in-cup checkpoint expects observation.images.overhead. The local feature inventory contains observation.images.front and observation.images.wrist. The operator stops before enabling motion because the front feed has no documented overhead mapping. The scorecard has stayed very clean. It also has no scores.",
        ],
      },
      {
        heading: "Copy this reporting structure",
        paragraphs: ["Use this template for your own observed attempt. The worked assessment linked below is metadata-only and supplies the checkpoint context for the hypothetical."],
        bullets: [
          "Source and setup — checkpoint commit, adapter revision, robot, gripper, camera mounts and feature keys, and framework version if known.",
          "Decisive check — what you expected, what you observed, and the evidence another person could inspect.",
          "Disposition — blocked before trial one. Record planned trials if declared, zero trials started, and success rate unmeasured.",
          "Condition for retry — state what evidence or configuration change would resolve the blocker. In the hypothetical, that means verifying the physical viewpoint and documenting the feature mapping.",
        ],
      },
    ],
  },
  {
    slug: "before-you-load-an-act-checkpoint-on-an-so-101",
    number: "07",
    title: "Before you load an ACT checkpoint on an SO-101: a worked compatibility check",
    summary: "Compare a real ball-in-cup checkpoint with your own setup using its camera inputs, six-value state and action vectors, and the runtime details its metadata leaves unresolved.",
    published: "November 23, 2026",
    datePublished: "2026-11-23",
    readTime: "4 min",
    label: "METADATA-ONLY ASSESSMENT",
    related: [
      { label: "Check camera names and physical viewpoints", href: "/field-notes/so-101-act-camera-names-and-viewpoints" },
      { label: "Map the six action values", href: "/field-notes/so-101-act-six-action-values" },
      { label: "Document a rollout blocked before trial one", href: "/field-notes/so-101-act-blocked-before-first-trial" },
      { label: "Run a metadata check on your own policy", href: "/validator#web-validator-title" },
    ],
    cta: {
      prompt: "Have evidence from this exact checkpoint? Share your camera keys, how you confirmed the action mapping, and the first check or trial that diverged.",
      label: "Share evidence →",
      href: "/participate",
    },
    sections: [
      {
        heading: "Start with the exact checkpoint",
        paragraphs: [
          "This Known Robot walkthrough uses abdul004/so101_act_policy_v5 at commit c14c7f4108c07c0c04ec90b7f110213130c14a9f. The upstream model card describes a ball-in-cup task on an SO-101 with overhead and wrist cameras. Known Robot inspected the repository metadata without downloading weights, running the policy, or moving a robot.",
        ],
      },
      {
        heading: "Compare the inputs and outputs your setup actually exposes",
        paragraphs: [
          "The validator detected a LeRobot ACT configuration with four named features. Compare these with the features at the policy interface after any preprocessing, using the same names and dimensions.",
        ],
        bullets: [
          "observation.images.overhead and observation.images.wrist each expect [3, 480, 640]. Match the feature names, channel layout, and dimensions. Then compare the camera viewpoints and preprocessing with the source setup.",
          "observation.state expects [6] and action returns [6]. Confirm the order, units, and meaning of each entry. Two six-value vectors can have the same shape while assigning different meanings to the same position.",
          "Worked example: a setup that exposes observation.images.front and observation.images.wrist has a feature-name mismatch at the policy interface. Check whether the front feed actually supplies the expected overhead view before mapping it to that key.",
        ],
      },
      {
        heading: "Record what remains unresolved",
        paragraphs: [
          "The exported manifest leaves the control frequency and LeRobot version unset and contains no resolved dependency versions. It names the training dataset but leaves its revision and feature schema unset. Record the expected control rate, framework version, gripper and calibration details, and feature semantics from a traceable source before treating a shape match as sufficient for a rollout.",
          "The model card reports results from the upstream author. The Known Robot assessment contains no measured trials and records compatibility as unverified. Its incomplete status identifies missing evidence for another team to reproduce the setup.",
        ],
      },
      {
        heading: "Reproduce the metadata check",
        paragraphs: [
          "From a checkout with robot-skill 1.6.0 installed, run the following commands. The first creates a local assessment bundle. The second checks its stored hashes and retained source files. You can also download the existing manifest from the source links.",
        ],
        command: [
          "robot-skill assess-hf abdul004/so101_act_policy_v5 --revision c14c7f4108c07c0c04ec90b7f110213130c14a9f --artifact-intent hardware_policy --artifact-intent task_policy --output so101-act-preflight",
          "robot-skill verify-assessment so101-act-preflight",
        ].join("\n"),
      },
    ],
    sources: [
      { label: "Pinned Hugging Face repository", href: "https://huggingface.co/abdul004/so101_act_policy_v5/tree/c14c7f4108c07c0c04ec90b7f110213130c14a9f" },
      { label: "Upstream model card at the assessed revision", href: "https://huggingface.co/abdul004/so101_act_policy_v5/blob/c14c7f4108c07c0c04ec90b7f110213130c14a9f/README.md" },
      { label: "Known Robot assessment", href: "/assessments/abdul004-so101-act-policy-v5-c14c7f4" },
      { label: "Download the assessed manifest (JSON)", href: "/assessments/abdul004-so101-act-policy-v5-c14c7f4/manifest.json" },
    ],
  },
  {
    slug: "what-a-lerobot-evaluation-dataset-proves",
    number: "06",
    title: "What a LeRobot evaluation dataset proves—and what it doesn’t",
    summary: "A practical evidence boundary for turning recorded evaluation episodes into portable compatibility knowledge without overstating what the data establishes.",
    published: "October 6, 2026",
    datePublished: "2026-10-06",
    readTime: "6 min",
    label: "EVIDENCE BOUNDARY",
    cta: {
      prompt: "Have a public LeRobot evaluation dataset we can map into a portable evidence record?",
      label: "Submit the artifact →",
      href: "/participate",
    },
    sections: [
      {
        heading: "Recorded episodes are evidence, not a complete conclusion",
        paragraphs: [
          "LeRobot’s evaluation workflow can record rollout episodes into a dataset while a policy runs on a robot. That is materially stronger than a model-card claim: it preserves observations and actions from an actual execution rather than only describing what reportedly happened.",
          "The dataset still does not establish every fact needed to compare results across teams. A trustworthy registry must retain what the artifact directly proves, identify what was declared elsewhere, and leave unsupported conclusions unresolved.",
        ],
      },
      {
        heading: "What the dataset can establish",
        paragraphs: [
          "When its metadata and files are intact, a LeRobot evaluation dataset can provide durable evidence about the recorded rollout and its declared capture contract.",
        ],
        bullets: [
          "The episodes, frames, observations and actions that were actually recorded.",
          "Declared robot type, camera feature names, tensor shapes, data types and capture frequency.",
          "Task descriptions and episode-level organization retained by the recording workflow.",
          "An immutable dataset revision when the repository is pinned to an exact commit.",
          "A reviewable artifact that another practitioner can inspect without rerunning the robot.",
        ],
      },
      {
        heading: "What it cannot establish by itself",
        paragraphs: [
          "A dataset can show that data was recorded, but it cannot independently prove that the declared policy produced every action, that the robot was calibrated as claimed, or that a success label followed a shared protocol.",
        ],
        bullets: [
          "The immutable policy revision, resolved preprocessing pipeline and weights digest unless they are explicitly bound to the dataset.",
          "Calibration correctness, camera placement, units, joint semantics or absolute-versus-delta action interpretation.",
          "The physical scene, reset procedure, intervention policy and safety constraints unless separately recorded.",
          "Who judged success, which predicate they used, and whether failures or aborted trials were retained.",
          "Independent verification. A self-recorded evaluation remains self-reported until another party reviews or reproduces it.",
        ],
      },
      {
        heading: "Preflight and rollout belong in separate evidence layers",
        paragraphs: [
          "Inspect Robots’ SO-101 adapter makes the boundary explicit. Its preflight can confirm declared dimensions, state keys, cameras and control semantics before motion, while its documentation warns that matching contracts do not prove identical unit interpretation or successful behavior.",
          "KnownRobot should therefore preserve a preflight result as validator-detected evidence and a rollout dataset as execution evidence. Neither should silently upgrade the other. A passing preflight is not a successful trial; a recorded trial is not automatically an independently verified result.",
        ],
      },
      {
        heading: "The minimum portable import",
        paragraphs: [
          "A useful importer should create a draft evidence record, never a verified claim. It should bind the source artifacts cryptographically and expose missing fields before publication.",
        ],
        bullets: [
          "Pinned dataset repository and commit, plus hashes for the inspected metadata and episode index.",
          "Pinned policy repository, commit and executable-policy fingerprint when available.",
          "Robot, sensors, calibration fingerprint, action/observation contract and runtime configuration.",
          "Task and protocol revision, success predicate, evaluator identity, intervention rules and trial outcomes.",
          "Separate labels for validator-detected facts, portable declarations, upstream claims and KnownRobot-measured or independently reviewed evidence.",
        ],
      },
      {
        heading: "The experiment",
        paragraphs: [
          "We are looking for one public LeRobot evaluation dataset to map into this evidence contract. The immediate goal is not to award a compatibility badge. It is to learn which facts survive the current recording workflow, which require a companion record, and which cannot be recovered after the run.",
          "The result will remain attributed to its original authors and will clearly distinguish recorded facts from interpretation. If you maintain a suitable public dataset, submit the immutable repository URL and revision through the participation page.",
        ],
      },
    ],
    sources: [
      { label: "LeRobot agent guide: evaluating policies", href: "https://github.com/huggingface/lerobot/blob/main/AGENT_GUIDE.md" },
      { label: "LeRobot dataset metadata implementation", href: "https://github.com/huggingface/lerobot/blob/main/src/lerobot/datasets/dataset_metadata.py" },
      { label: "Inspect Robots SO-101: preflight, execution and safety boundaries", href: "https://github.com/robocurve/inspect-robots-so101" },
      { label: "KnownRobot interoperability proposal for portable preflight and rollout evidence", href: "https://github.com/robocurve/inspect-robots-so101/issues/28" },
    ],
  },
  {
    slug: "same-checkpoint-different-executable-policy",
    number: "05",
    title: "Same checkpoint, different executable policy",
    summary: "Why repository and commit identity are necessary but insufficient when normalization, processors and controller conventions are resolved at runtime.",
    published: "October 3, 2026",
    datePublished: "2026-10-03",
    readTime: "6 min",
    label: "OPEN EVIDENCE QUESTION",
    cta: {
      prompt: "Which resolved runtime value has changed the behavior of a policy you reproduced?",
      label: "Add direct evidence →",
      href: "/participate",
    },
    sections: [
      { heading: "A commit identifies stored inputs, not every resolved behavior", paragraphs: ["Pinning a policy repository and commit is essential: without an immutable revision, the underlying files can change after an evaluation is reported. But the revision alone may not identify the executable policy that produced a rollout.", "At load time, a robotics stack can select normalization statistics, preprocessors, postprocessors, action conventions and controller behavior. If those resolved values are not captured, two teams can cite the same checkpoint while executing materially different control pipelines."] },
      { heading: "Normalization is part of policy identity", paragraphs: ["A model commonly predicts normalized actions. The robot receives physical commands only after those outputs are unnormalized and interpreted through a controller. Different statistics, units, joint order, clipping or controller conventions can turn the same tensor into a different motion.", "A durable record should preserve the digest of the resolved normalization data actually used by the rollout—not only the path of a statistics file that can later be replaced or selected differently."] },
      { heading: "Processors can change the executable contract", paragraphs: ["Camera renaming, resizing, observation selection, action tokenization and safety postprocessing can alter what the model observes or what the robot executes. Their ordered identities and configurations belong beside the checkpoint identity.", "This does not mean every processor choice is a new trained model. It means a measured result must make the effective execution pipeline distinguishable from another pipeline that shares the weights."] },
      { heading: "The proposed executable-policy fingerprint", paragraphs: ["Known Robot’s current working proposal is a content-addressed fingerprint calculated from resolved runtime facts. It would supplement—not replace—the repository and revision."], bullets: ["Immutable policy repository, revision and weights digest.", "Resolved normalization-statistics digest and selection rule.", "Ordered preprocessing and postprocessing identities, versions and configuration digests.", "Observation and action schema, joint order, units, coordinate frames and clipping rules.", "Controller convention and hardware adapter identity.", "Framework, runtime and dependency-lock revisions.", "Execution topology when batching, concurrency or state sharing can affect results."] },
      { heading: "What the fingerprint would and would not prove", paragraphs: ["A matching fingerprint would establish that two reports declare the same executable contract. It would not prove that either policy ran successfully, that the hardware was calibrated equivalently, or that the evaluation followed its stated protocol.", "Those remain measured-evidence questions. The purpose of the fingerprint is narrower: prevent unlike executions from being silently pooled under one checkpoint identity."] },
      { heading: "The question for practitioners", paragraphs: ["Which runtime value has caused two apparently identical policy runs to diverge in your work? The answer should determine the smallest useful fingerprint. Known Robot will treat this as an open evidence question until independently reported failures justify each required field."] },
    ],
    sources: [
      { label: "LeRobot issue #4617: policy identity and resolved controller conventions", href: "https://github.com/huggingface/lerobot/issues/4617" },
      { label: "Same Weights, Different Robot", href: "https://arxiv.org/abs/2606.03724" },
      { label: "LeRobot issue #4548: checkpoint preprocessing and evaluation mismatch", href: "https://github.com/huggingface/lerobot/issues/4548" },
      { label: "LeRobot issue #4327: evaluation concurrency changes results", href: "https://github.com/huggingface/lerobot/issues/4327" },
      { label: "LeRobot policy contribution and evaluation guidance", href: "https://github.com/huggingface/lerobot/blob/main/docs/source/bring_your_own_policies.mdx" },
    ],
  },
  {
    slug: "five-reasons-policies-fail-to-transfer",
    number: "01",
    title: "Five reasons robot policies fail to transfer",
    summary: "A baseline synthesis of public LeRobot reports and cross-embodiment research, published before our first interview cycle so practitioners can challenge it.",
    published: "September 8, 2026",
    datePublished: "2026-09-08",
    readTime: "6 min",
    sections: [
      { heading: "Transfer is a configuration problem before it is a model problem", paragraphs: ["A policy is usually discussed as though its weights contain the whole behavior. In practice, behavior emerges from a policy combined with calibration, sensor placement, action conventions, control timing, dependencies, and the physical task definition. A mismatch in any one layer can invalidate the result.", "Public LeRobot reports show that even calibration files and identifiers can determine whether an otherwise valid workflow moves safely. That makes configuration provenance part of the executable artifact, not supplementary documentation."] },
      { heading: "1. Calibration is local and easy to lose", paragraphs: ["The same robot family does not guarantee the same joint offsets, ranges, direction conventions, or gripper behavior. LeRobot stores calibration by robot identifier and requires that identifier to remain consistent across calibration, recording, and evaluation."], bullets: ["Record the calibration method and tool version.", "Identify calibration artifacts by digest without publishing device secrets.", "Distinguish mechanical configuration from software normalization."] },
      { heading: "2. Sensors silently redefine the task", paragraphs: ["Camera location, resolution, frame rate, lens, crop, lighting, and synchronization change the observations available to a policy. A repository that says only “two RGB cameras” has not described a reproducible input contract."] },
      { heading: "3. Action and observation contracts drift", paragraphs: ["A matching tensor shape does not guarantee matching semantics. Joint order, units, normalization, coordinate frames, gripper direction, and end-effector conventions can differ while the software still runs."] },
      { heading: "4. Runtime timing is part of behavior", paragraphs: ["Control frequency, inference latency, dropped frames, and actuator communication affect the closed loop. Reporting model architecture without the runtime envelope can make a successful policy appear portable when it is not."] },
      { heading: "5. Success rates lack a shared denominator", paragraphs: ["A percentage cannot be compared without the task-reset procedure, success rule, trial count, object distribution, intervention policy, and failure handling. Video demonstrates possibility; a protocol and trial record establish repeatability."] },
      { heading: "Our current hypothesis", paragraphs: ["The first useful artifact is a machine-readable transfer record binding an immutable policy revision to a hardware profile, calibration fingerprint, observation/action contract, runtime envelope, and explicit evaluation protocol. This is a hypothesis to test, not a settled standard."] }
    ],
    sources: [
      { label: "LeRobot imitation-learning robot guide", href: "https://github.com/huggingface/lerobot/blob/main/docs/source/il_robots.mdx" },
      { label: "LeRobot calibration failure report #3942", href: "https://github.com/huggingface/lerobot/issues/3942" },
      { label: "LeRobot homing-offset analysis #3587", href: "https://github.com/huggingface/lerobot/issues/3587" },
      { label: "Open X-Embodiment", href: "https://arxiv.org/abs/2310.08864" }
    ]
  },
  {
    slug: "missing-from-policy-repositories",
    number: "02",
    title: "What is missing from most robot-policy repositories",
    summary: "A practical inventory of the evidence needed to decide whether reproducing a policy is feasible before purchasing hardware or spending a week integrating it.",
    published: "September 8, 2026",
    datePublished: "2026-09-08",
    readTime: "5 min",
    sections: [
      { heading: "A repository is not yet a reproducibility record", paragraphs: ["Source code and model weights are necessary, but they do not answer the decision a practitioner actually faces: will this specific artifact run on my specific setup, and what result should I expect?", "The missing information generally falls into six contracts. Each should be explicit, versioned, and separable from prose."] },
      { heading: "The six contracts", paragraphs: ["A useful transfer record describes the artifact, embodiment, sensing, action, runtime, and evaluation contracts."], bullets: ["Artifact: immutable source, weights, dataset, container, license, and dependency revisions.", "Embodiment: robot model, actuators, firmware, end effector, physical modifications, and calibration fingerprint.", "Sensing: camera and sensor models, placement, intrinsics, resolution, rate, transforms, and preprocessing.", "Action: joint order, units, coordinate frames, normalization, clipping, and safety limits.", "Runtime: compute hardware, drivers, inference latency, control frequency, and communication path.", "Evaluation: task definition, reset procedure, success rule, trials, interventions, seeds, and raw evidence."] },
      { heading: "What should remain private", paragraphs: ["Reproducibility does not require publishing credentials, facility layouts, proprietary datasets, serial numbers, human-subject data, or exploitable safety details. The record should support hashes, redacted fields, and controlled evidence while keeping the public claim precise about what was not disclosed."] },
      { heading: "A decision-oriented test", paragraphs: ["A repository is sufficiently described when an independent practitioner can estimate required hardware, integration work, safety constraints, and evaluation cost before downloading large artifacts. Our interviews will test which fields actually change that decision."] }
    ],
    sources: [
      { label: "LeRobot hardware integration guidance", href: "https://huggingface.co/docs/lerobot/main/en/integrate_hardware" },
      { label: "LeRobot SO-101 policy incompatibility report #1387", href: "https://github.com/huggingface/lerobot/issues/1387" },
      { label: "LeRobot open-source stack paper", href: "https://arxiv.org/abs/2602.22818" }
    ]
  },
  {
    slug: "minimum-reproducibility-record",
    number: "03",
    title: "The minimum reproducibility record for manipulation research",
    summary: "A deliberately small proposed record that can live beside an existing GitHub or Hugging Face repository without forcing anyone onto a new platform.",
    published: "September 8, 2026",
    datePublished: "2026-09-08",
    readTime: "7 min",
    sections: [
      { heading: "Start with the smallest record that can disprove a claim", paragraphs: ["A first specification should not attempt to describe every robot. It should capture enough information to tell two genuinely different experiments apart and make failures diagnosable.", "The record belongs in the contributor’s existing repository. A registry should index and verify it, not demand custody of the policy."] },
      { heading: "Required identity", paragraphs: ["Every result should bind to immutable revisions of the policy, manifest, benchmark, dataset where applicable, and execution environment. Human-readable version tags are useful, but content digests prevent a tag from changing underneath a result."] },
      { heading: "Required configuration", paragraphs: ["For low-cost LeRobot manipulation, the initial record should capture robot family, leader/follower configuration, end effector, motor and firmware family, calibration fingerprint, sensor arrangement, observation/action schema, control rate, compute target, and relevant dependency lockfile."] },
      { heading: "Required evaluation evidence", paragraphs: ["A result needs a named benchmark version, explicit success predicate, trial and success counts, intervention count, reset procedure, evaluator identity, timestamps, and evidence hashes. The platform should derive the displayed percentage from counts rather than accepting an unexplained percentage."] },
      { heading: "Trust must be graduated", paragraphs: ["Self-tested, independently reproduced, controlled-runner verified, and laboratory verified are different claims. Displaying them as levels lets the network grow before formal certification exists without pretending every submission has equal assurance."] },
      { heading: "The interview question behind every field", paragraphs: ["For each proposed field we will ask: did this information affect whether you could reproduce the policy or diagnose the failure? Fields that never change a decision should not burden contributors. Missing fields that repeatedly cost time become required."] }
    ],
    sources: [
      { label: "Open X-Embodiment standardized datasets", href: "https://arxiv.org/abs/2310.08864" },
      { label: "LeRobot robot interface", href: "https://huggingface.co/docs/lerobot/main/api/robots" },
      { label: "MCAP multimodal robotics logs", href: "https://mcap.dev/" }
    ]
  },
  {
    slug: "what-the-validator-cannot-infer",
    number: "04",
    title: "What the first robot-skill validator cannot infer",
    summary: "Release notes from turning the proposed reproducibility record into a working local inspector—and the evidence automation must not pretend to know.",
    published: "September 8, 2026",
    datePublished: "2026-09-08",
    readTime: "4 min",
    cta: {
      prompt: "See which gaps the current validator can identify in a public policy repository.",
      label: "Try the web validator →",
      href: "/validator#web-validator-title",
    },
    sections: [
      { heading: "Automation should expose uncertainty", paragraphs: ["Version 1.0 can inventory configuration files, dependency declarations, repository identity, common framework and architecture markers, robot names, dataset references, shapes, sensors, and control frequency. It writes what it finds into a portable manifest.", "It deliberately uses null values and explicit findings when evidence is missing. Guessing a gripper, framework version, calibration, or success rate would make a clean-looking record less trustworthy than an incomplete one."] },
      { heading: "The hardest evidence is experiential", paragraphs: ["A repository scan cannot prove that a policy ran, that an adapter preserves action semantics, or that a reported result followed a particular reset and success protocol. Compatibility and evaluations therefore require evidence supplied by a practitioner; the tool never converts textual similarity into a verified claim."] },
      { heading: "Repository conventions are inconsistent", paragraphs: ["The first implementation recognizes several common JSON keys, README markers, dependency files, and Git metadata. That catches straightforward LeRobot-style layouts, but custom Hydra trees and Python-constructed configurations may remain opaque because the inspector never imports or executes target code."], bullets: ["Safe inspection takes priority over maximal inference.", "Stable finding codes make failures usable in CI and bug reports.", "Ten representative layouts protect the current detection contract; real-world reports will determine the next adapters."] },
      { heading: "The useful output is the missing list", paragraphs: ["The validator is valuable before it can fill every field. A maintainer can run it, commit the draft, and resolve a finite list of absent claims. Another team can inspect the same record before buying hardware or beginning integration."] }
    ],
    sources: [
      { label: "robot-skill 1.0 implementation", href: "https://github.com/arcofdescent1/knownrobot/tree/v1.0.0/robot_skill" },
      { label: "robot-skill 1.0 schema", href: "https://github.com/arcofdescent1/knownrobot/blob/v1.0.0/embodied-registry/schema/robot-skill.schema.json" },
      { label: "Validator test suite", href: "https://github.com/arcofdescent1/knownrobot/blob/v1.0.0/tests/test_cli.py" }
    ]
  }
];

export function getFieldNote(slug: string) { return fieldNotes.find((note) => note.slug === slug); }
