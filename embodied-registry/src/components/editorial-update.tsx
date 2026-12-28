import Link from "next/link";
const reviews: Record<string,[string,string,string]> = {
  "a1000000-0000-4000-8000-000000000001":["Which runtime details still need verification?","Record the control rate separately from dataset FPS. Include the exact checkpoint and dataset commits, feature mapping, normalization, dependency lockfile and environment version. The linked ACT example shows how to compare inputs. It cannot establish the execution settings for this checkpoint. An executed configuration remains welcome.","pusht-act-policy-dataset-feature-map"],
  "a1000000-0000-4000-8000-000000000002":["Independent trial still needed","Before attempting the ball-in-cup task, document the camera viewpoints, joint order, calibration and stop conditions. If a view cannot be matched, report that blocker separately from attempted trials. Our setup walkthrough covers this checkpoint. We have no independent physical trial to report.","before-you-load-an-act-checkpoint-on-an-so-101"],
  "a1000000-0000-4000-8000-000000000003":["Start with the adapted policy","Name one task and pin the fine-tuned checkpoint, its dataset and the base revision separately. Record the image keys and any placeholder cameras before evaluating. The linked comparison shows a camera discrepancy. It does not establish performance for the base model. Please include failed trials and the evaluation protocol.","smolvla-metaworld-camera1"],
};
export function EditorialUpdate({id}:{id:string}){
  const entry=reviews[id];
  if(!entry) return null;
  return <aside className="boundary-note"><p className="eyebrow">Known Robot Editorial · December 28, 2026</p><h2>{entry[0]}</h2><p>{entry[1]}</p><Link href={"/field-notes/"+entry[2]}>Read the related investigation →</Link></aside>;
}
