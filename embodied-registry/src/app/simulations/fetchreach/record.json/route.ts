import {getFieldNote} from "@/lib/field-notes";
export function GET(){
  const note=getFieldNote("fetchreach-feedback-control")!;
  return Response.json({
    type:"editorial_simulation", environment:"FetchReach-v4", engine:"MuJoCo 3.6.0",
    publisher:note.byline, published:note.datePublished,
    hardware_trial:false, independent_reproduction:false,
    protocol:{seeds:"0 through 19, paired",steps:50,metric:"final is_success"},
    results:[{controller:"zero",trials:20,successes:0,mean_final_mm:144.47},
      {controller:"feedback",trials:20,successes:20,mean_final_mm:1.81}],
    report:"https://knownrobot.com/field-notes/"+note.slug,sources:note.sources
  });
}
