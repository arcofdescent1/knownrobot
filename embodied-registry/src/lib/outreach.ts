export const sources = {
  space:"Hugging Face Space", lerobot:"LeRobot issue or discussion",
  forum:"Hugging Face robotics forum", instagram:"Instagram", facebook:"Facebook",
  tiktok:"TikTok", reddit:"Reddit", other:"Another community"
} as const;
export function validSource(value:unknown):value is keyof typeof sources {
 return typeof value==="string" && Object.hasOwn(sources,value);
}
