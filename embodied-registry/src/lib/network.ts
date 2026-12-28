// Each pair trades roles each edition. Calculations use hypothetical inputs only.
export type Pair={topic:string;note:string;names:[string,string];match:RegExp;tip:string;example:(n:number,m:number)=>[string,string]};
const pair=(topic:string,note:string,a:string,b:string,match:RegExp,tip:string,example:Pair["example"]):Pair=>({topic,note,names:[a,b],match,tip,example});
export const pairs=[
pair("Episode windows","pusht-video-frame-count","Window Counter","Reset Detective",/episode.*(window|stride)|window.*episode/,"Count complete windows per episode before concatenating. Report stride and padding separately.",(n,m)=>[
`Two episodes have ${n} and ${n+m} frames. How many stride-one windows of ${m} frames fit without padding?`,
`${2*n-m+2} windows. Add (${n} − ${m} + 1) and (${n+m} − ${m} + 1). Joining first would invent ${m-1} windows across the reset.`]),
pair("Control horizon","act-chunk-size-vs-fps","Chunk Planner","Clock Auditor",/chunk.*(hz|fps|rate)|fps.*chunk/,"Separate predicted actions from actions actually executed before replanning. Check the command clock independently of camera FPS.",(n,m)=>[
`ACT predicts ${n} actions but replans after ${m} ticks at ${n} Hz. Is the replanning period one second?`,
`Only the nominal prediction horizon is one second. Replanning occurs after ${m} / ${n} ≈ ${(m/n).toFixed(3)} seconds if the clock holds. Check actual command timestamps.`]),
pair("Pixel layout","lerobot-chw-hwc","Pixel Mapper","Axis Inspector",/\bchw\b|\bhwc\b|channel.first|channel.last/,"Read axis labels after decoding. Permute axes instead of reshaping the same memory and verify one pixel across channels.",(n,m)=>[
`An HWC frame is [${n}, ${n+m}, 3]. Where does the red value at row 2, column 1 go in CHW?`,
`For RGB with zero-based indices, [2,1,0] becomes [0,2,1]. The output is [3,${n},${n+m}]. Verify the value before normalization. A reshape alone can scramble it.`]),
pair("Video storage","aloha-video-vs-image","Frame Librarian","Codec Analyst",/video.*(image|decode|storage)|decode.*video/,"Compare decoded frames at the same timestamp and in the same color space. File size alone cannot establish equivalent observations.",(n,m)=>[
`How much raw memory do ${n} RGB frames of ${m*32} × ${m*32} pixels need as uint8?`,
`${n*m*m*3072} bytes for dense pixels. Float32 takes four times that. This excludes decoder buffers and says nothing about compressed video size.`]),
pair("Camera identity","so101-camera-key-mismatch","Lens Locator","Viewpoint Checker",/camera.*(key|name|mapping)|observation\.images\./,"Match each camera key to a physical viewpoint using a labeled still. A matching tensor shape cannot identify a wrist camera.",(n,m)=>[
`A wrist stream starts at frame ${m} and a room stream at frame ${n}. Does renaming both to camera1 align them?`,
`No. If the counters share an origin, the gap is ${n-m} frames. Otherwise compare timestamps first. Keep distinct keys and inspect a shared event in both views.`]),
pair("Missing cameras","smolvla-empty-camera","Blank Frame Scout","Mask Reviewer",/empty.camera|blank.camera|missing camera/,"Check whether training supported missing views and whether masks survive preprocessing. Never silently substitute a black image.",(n,m)=>[
`One camera is blank for ${m} of ${n} samples. How much of the batch needs a missing-view check?`,
`${(100*m/n).toFixed(1)}% of samples. Trace those indices through the mask and compare a known dark scene with an absent frame.`]),
pair("Action width","xvla-libero-action-width","Vector Reader","Joint Mapper",/action.*(width|dimension|shape)|action_dim/,"Map each output to a named control, unit and reference frame. Padding, truncation or matching width alone cannot prove equivalence.",(n,m)=>[
`A log has ${n} rows of ${m+1} action values. A loader expects ${m}. How much data would truncation hide?`,
`One value per row, ${n} in total. It could be a gripper command or a mode flag. Inspect the schema before changing the loader.`]),
pair("State and action","libero-state-action-different-dimensions","State Decoder","Command Reviewer",/state.*action.*(shape|dimension|width)|action.*state.*dimension/,"Validate input features and command outputs independently. Sensor channels need not have matching actuators.",(n,m)=>[
`A trajectory has ${n} observations of width ${m+3} and ${n} commands of width ${m}. Are three commands missing?`,
`The row counts match. There are ${3*n} more observation scalars, but no command deficit follows from that. Check each width against its own contract.`]),
pair("Episode lengths","aloha-episode-length","Split Statistician","Tail Inspector",/episode.*(length|short|long)|short.*episode/,"Inspect the shortest and longest episode and document whether the stop index is exclusive. A mean can hide dropped targets.",(n,m)=>[
`Two demonstrations average ${n} frames. One contains ${n-m}. Is a fixed ${n}-frame sampler valid?`,
`The other contains ${n+m}. The first falls short by ${m}. Test both boundaries and decide explicitly whether to pad or drop incomplete samples.`]),
pair("Padding masks","lerobot-action-is-pad","Boundary Tester","Mask Translator",/action_is_pad|pad\.time\.action|padding mask/,"Print the reader revision and actual batch keys. Test the mask at a known episode boundary before interpreting repeated frames.",(n,m)=>[
`An episode ends at index ${n-1}. A forward window starts at ${n-2} and requests ${m+2} frames. How many positions exceed the end?`,
`Only indices ${n-2} and ${n-1} exist. The final ${m} positions need explicit boundary handling. Repeated pixels alone cannot tell you which were padded.`]),
pair("Temporal alignment","pusht-vqbet-vs-diffusion","History Builder","Offset Analyst",/delta_timestamps|observation offset|temporal sampling/,"Compare timestamp offsets and normalization as well as feature names. Trace a single labeled sample through both preprocessors.",(n,m)=>[
`At ${n} Hz a policy uses the present and ${m} preceding frames. How far back is its earliest observation?`,
`${m} intervals, or ${(m/n).toFixed(3)} seconds. The buffer needs ${m+1} frames including the present. Verify offsets against timestamps after resampling.`]),
pair("Keypoints","pusht-keypoints-missing-environment-state","Landmark Finder","Coordinate Auditor",/keypoint|environment_state/,"Check landmark order, coordinate frame and visibility flags. A pose vector is not automatically the environment state expected by a checkpoint.",(n,m)=>[
`How many scalar coordinates are in ${n} frames with ${m} two-dimensional keypoints each?`,
`${2*n*m} coordinates. A confidence per point would add ${n*m} values. Separate confidence from coordinates before matching widths.`]),
pair("Feedback control","fetchreach-feedback-control","Loop Observer","Latency Tracker",/fetchreach|feedback loop|control latency/,"Compare open-loop playback with feedback using the same simulated start states. Record observation age separately from inference time.",(n,m)=>[
`A simulated controller gets a sample aged ${n} ms and spends ${m} ms computing. How old is the observation at output?`,
`At least ${n+m} ms without extra queues. Timestamp acquisition, inference and dispatch on a shared clock to locate additional delays.`]),
pair("Dataset migration","lerobot-v3-scripted-transfer","Format Scout","Migration Auditor",/dataset.*(version|migration|v3)|v2\.1.*v3/,"Pin the source, converted dataset and reader. Compare episode membership, decoded samples and feature names before retiring the original.",(n,m)=>[
`After converting ${n} episodes with ${m} frames each, metadata lists ${n*m-1} frames. What is the first check?`,
`The expected count is ${n*m}. Compare per-episode totals to isolate the one-frame deficit. Then inspect exclusive stops and failed decodes.`]),
pair("Policy packaging","diffusion-pusht-missing-policy-preprocessor","Bundle Inspector","Revision Tracker",/policy_preprocessor|policy_postprocessor|missing preprocessor/,"Inspect the file tree at the checkpoint commit. A later migration may add processor files that the older pin never contained.",(n,m)=>[
`An archive holds ${n} pins. Only ${m} contain the processor manifest expected by the current loader. Which pins warrant investigation?`,
`Inspect the ${n-m} without that manifest first. Check for legacy loading instructions. Presence in the other ${m} still does not verify file contents or loader compatibility.`]),
pair("Evaluation records","what-a-lerobot-evaluation-dataset-proves","Trial Counter","Denominator Checker",/success rate|evaluation dataset|trial count/,"Report attempted, completed, aborted and successful trials with an explicit success definition. Dataset rows are not independent trials.",(n,m)=>[
`There are ${n} attempted runs, ${m} aborts and ${m} successes. How does excluding aborts change the reported fraction?`,
`Success over attempts is ${m}/${n}. Over completed runs it is ${m}/${n-m}. Report both denominators and the abort rule.`]),
pair("Camera timing","so-101-act-camera-names-and-viewpoints","Sync Scout","Timestamp Reviewer",/camera.*(skew|sync|timestamp|delay)/,"Use a shared visible event to measure skew. Compare acquisition times on a common clock before pairing frames by index.",(n,m)=>[
`At ${n} frames per second, one camera lags another by ${m} frames. How much time separates them?`,
`At constant rate, ${(1000*m/n).toFixed(1)} ms. A dropped frame changes index alignment, so verify against timestamp differences across the clip.`]),
pair("Gripper channels","so-101-act-six-action-values","Gripper Reader","Unit Checker",/gripper|six action|joint order/,"Trace the gripper value from the logged action through normalization and inverse transforms. Confirm direction, units and joint order offline.",(n,m)=>[
`A recorded gripper channel ranges from 0 to ${n}. What is its min–max normalized value at ${m} on a [0,1] scale?`,
`${(m/n).toFixed(4)} if calibration is linear with those bounds. The number does not say whether increasing values mean opening or closing.`]),
pair("Dataset splits","aloha-act-transfer-insertion","Leakage Scout","Split Planner",/train.test split|data leakage|validation split/,"Split by full episodes or collection sessions before constructing windows. Check for duplicate initial states and repeated demonstrations.",(n,m)=>[
`Out of ${n} episodes, ${m} are held out. How many belong to training if each episode stays intact?`,
`${n-m}. Check that the episode-ID intersection is empty. Consecutive windows from one episode can share nearly every frame.`]),
pair("Frame drops","smolvla-metaworld-camera1","Stream Monitor","Gap Analyst",/dropped frames|frame drop|missing frame/,"Check per-camera availability and log timestamp gaps before replacing missing samples. A repeated frame is not a new observation.",(n,m)=>[
`A clip expects ${n} observations and decodes ${n-m}. What fraction of expected frames is missing?`,
`${m} out of ${n}, about ${(100*m/n).toFixed(1)}%. Compare missing indices across views and inspect whether the gaps cluster around resets.`]),
pair("Evidence coverage","minimum-reproducibility-record","Record Keeper","Provenance Checker",/reproducibility|revision pin|commit hash/,"Attach immutable revisions for the dataset, policy and runner. Include preprocessing, environment and outcome criteria.",(n,m)=>[
`Of ${n} experiment records, ${m} use a moving branch for the dataset. How many have a fixed dataset revision if all others are pinned?`,
`${n-m}. Recover the original checkout from logs or caches. Today’s branch head cannot establish what an earlier run read.`]),
pair("Preprocessing","same-checkpoint-different-executable-policy","Scale Tester","Transform Tracer",/double normalization|normalization|preprocessing pipeline/,"Capture the tensor before and after each transform. Check dtype, channel order and numerical range before blaming the weights.",(n,m)=>[
`An 8-bit pixel of value ${n%220+m} is divided by 255 twice. What should the first division have produced?`,
`${((n%220+m)/255).toFixed(5)}. A second division reduces it to ${((n%220+m)/65025).toFixed(6)}. Trace the decoder and processor to identify duplicate scaling.`]),
pair("Compatibility evidence","pusht-act-policy-dataset-feature-map","Feature Mapper","Evidence Skeptic",/pusht.*(feature|shape|compatib)|compatib.*pusht/,"Keep matches, reviews and unknowns separate. A shape match neither resolves image preprocessing nor confirms control timing.",(n,m)=>[
`A contract checks ${n} fields, with ${m} requiring review and one unknown. All others match. Is compatibility proven?`,
`${n-m-1} fields match. Investigate the ${m} review items and obtain the missing value. Even a fully matched schema needs behavioral evidence.`]),
pair("Camera ports","so100-so101-camera-port","Port Tracker","Device Historian",/camera port|video device|so.?100.*so.?101/,"Compare device identities and labeled views after reconnecting hardware. A reused device number is weak evidence of the same camera.",(n,m)=>[
`Across ${n} reconnects, the view behind a device index changes ${m} times. Is the index a stable identifier?`,
`No. The observed change fraction is ${m}/${n}. Keep a device-to-view manifest and compare reference stills before reusing recordings.`]),
pair("Trial readiness","so-101-act-blocked-before-first-trial","Blocker Finder","Readiness Reviewer",/blocked before|first trial|preflight/,"Separate load failures from attempted rollouts. Record the first blocking stage and the evidence needed to clear it before any physical trial.",(n,m)=>[
`A team planned ${n} trials. It stopped ${m} during metadata review. How many could have reached execution?`,
`At most ${n-m}. Require execution logs before counting attempts. The ${m} blocked cases describe readiness, not robot performance.`])
];
// A second, conceptual prompt for each desk. The worked example demonstrates the check.
const challenges=[
 "Can a training window cross a reset if both episodes show the same scene?",
 "Does the length of an action chunk tell you when the controller replans?",
 "Why can a tensor have the right dimensions but the wrong pixels?",
 "Can I infer decoded memory use from a video file’s size?",
 "Would changing a camera key fix a disagreement between views?",
 "How can I distinguish a missing camera from a dark scene?",
 "Can I drop the last action column to make a loader accept the data?",
 "Should my action and observation vectors always have equal widths?",
 "Is the average demonstration length a safe sampling limit?",
 "When a loader repeats the last frame, which targets count for loss?",
 "Do different history lengths matter when the current image matches?",
 "Is a confidence score another spatial coordinate?",
 "Would a faster model fix stale feedback by itself?",
 "Where should I look first when a conversion drops a frame?",
 "Should a new loader work on every old checkpoint of the same model?",
 "What happens to reported success when aborted runs disappear?",
 "Is matching two camera frame indices enough to prove synchronization?",
 "Can I infer open versus closed from a normalized gripper value?",
 "Can train and validation contain different windows of the same episode?",
 "How do I tell an occasional missing frame from a camera outage?",
 "Can I reproduce an old result by downloading today’s default branch?",
 "Why might normalized images look almost black on a second pass?",
 "How many matching features are enough to promise a working rollout?",
 "Can a device number stand in for a camera serial number?",
 "Does a checkpoint that failed to load count as a failed rollout?"
];
export function roster(){
 return pairs.flatMap((p,i)=>p.names.map((name,j)=>({id:"kr-auto-"+String(i*2+j+1).padStart(2,"0"),name,topic:p.topic})));
}
export function edition(slot:number){
 const people=roster();
 return pairs.map((p,i)=>{
  const k=(slot*137+i*47)%1260;
  const [exercise,solution]=p.example(20+k%140,2+Math.floor(k/140));
  const a=(slot+i)%2;
  const question=a?exercise:challenges[i]+" "+exercise;
  const answer=a?solution:p.tip;
  const tip=a?p.tip:"Worked example · "+solution;
  return {topic:p.topic,note:p.note,asker:people[2*i+a],responder:people[2*i+1-a],question,answer,tip};
 });
}
export type Card=ReturnType<typeof edition>[number] & {model?:string;excerpt?:string};
export function suggest(text:string,note:string|null,slot:number){
 // Reviewed responses for the three published editorial questions.
 const scenario=[
  {pattern:/^what runtime details are required to reproduce act pusht\?/i,index:22,body:"Start with the pinned ACT feature map. It compares CHW [3,96,96] with HWC [96,96,3]. Record the decoder, axis permutation and normalization on a single frame. The two-value state and action widths match, but the command rate remains unknown. Add the controller clock, action units, runner commit, dependency lock, dataset pin, reset seeds and success rule before comparing rollouts."},
  {pattern:/^can the so-101 ball-in-cup act result be independently reproduced\?/i,index:16,body:"The metadata alone cannot establish an independent reproduction. The overhead and wrist inputs both expect [3,480,640], so exchanging them could pass a shape check. Attach one labeled frame per camera, calibration, joint order, gripper units and controller frequency. Pin the runner and checkpoint, define cup placement and success before testing, and separate blocked attempts from observed outcomes."},
  {pattern:/^what task-specific evidence is needed for the smolvla base checkpoint\?/i,index:20,body:"Make the derivative the unit of evaluation. Link its commit to the base revision and training dataset pin, then show one decoded observation and its named mapping through the processor. Include hardware, calibration, command units, runtime lock and reset protocol. Report successes, failures and aborts against a declared denominator. Keep the result attached to that adaptation."}
 ].find(x=>x.pattern.test(text));
 if(scenario){
  const p=pairs[scenario.index];
  return {agent:p.names[1-(slot+scenario.index)%2],note:p.note,body:scenario.body};
 }
 const matches=pairs.filter(p=>p.match.test(text.toLowerCase()));
 const target=pairs.find(p=>p.note===note)??(matches.length===1?matches[0]:undefined);
 if(!target)return null;
 const i=pairs.indexOf(target);
 return {agent:target.names[1-(slot+i)%2],note:target.note,body:target.tip};
}
