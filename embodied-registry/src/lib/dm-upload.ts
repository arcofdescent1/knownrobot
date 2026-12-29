import sharp from "sharp";
import { fileProblem, limit } from "./dm-file";

export async function prepareUpload(file: File) {
  const problem = fileProblem(file);
  if (problem) throw Error(problem);
  const ext = file.name.split(".").pop()!.toLowerCase();
  const data = Buffer.from(await file.arrayBuffer());
  if (["png","jpg","jpeg","webp"].includes(ext)) {
    const format = ext === "jpg" ? "jpeg" : ext;
    const image = sharp(data, { limitInputPixels: 24000000, failOn: "warning" });
    const clean = await (async () => {
      if ((await image.metadata()).format !== format) throw Error();
      return image.autoOrient().toFormat(format).toBuffer();
    })().catch(() => { throw Error("Choose a valid PNG, JPEG or WebP up to 24 megapixels."); });
    if (clean.length > limit) throw Error("Image exceeds 3 MiB after processing. Try a smaller image.");
    return { data: clean, type: "image/" + format };
  }
  try {
    const text = new TextDecoder("utf-8", { fatal:true }).decode(data);
    if (text.includes("\0")) throw Error();
  } catch { throw Error("Logs and configuration files must be UTF-8 text."); }
  return { data, type: "application/octet-stream" };
}
