export const limit = 3 * 1024 * 1024;
export const extensions = ".png,.jpg,.jpeg,.webp,.log,.txt,.json,.jsonl,.yaml,.yml,.toml,.ini,.cfg,.conf,.csv,.xml,.urdf";
export function fileProblem(file: File) {
  if (!file.size || file.size > limit) return "Choose a non-empty file up to 3 MiB.";
  if (!/^[a-z0-9_() -][a-z0-9_(). -]{0,118}\.[a-z0-9]+$/i.test(file.name) ||
      !extensions.split(",").includes(file.name.slice(file.name.lastIndexOf(".")).toLowerCase()))
    return "Use a short, simple filename and a supported image, log or configuration format.";
}

export function batchProblem(files: File[]) {
  if (files.length > 5) return "Choose up to five attachments per message.";
  for (const file of files) {
    const problem = fileProblem(file);
    if (problem) return problem;
  }
  if (files.reduce((sum,file)=>sum+file.size,0)>limit) return "Attachments must total 3 MiB or less.";
}

export type Attachment = { name:string; bytes:number; type:string };
export function attachments(m:{attachment_name:string|null; attachment_bytes:number; attachment_type:string; extra_files:Attachment[]}):Attachment[] {
  if (!m.attachment_name) return [];
  return [{name:m.attachment_name,bytes:m.attachment_bytes,type:m.attachment_type},...(m.extra_files ?? [])];
}
export const objectKey = (id:string,index:number) => index ? id+"-"+index : id;
