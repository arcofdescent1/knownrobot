export const limit = 3 * 1024 * 1024;
export const extensions = ".png,.jpg,.jpeg,.webp,.log,.txt,.json,.jsonl,.yaml,.yml,.toml,.ini,.cfg,.conf,.csv,.xml,.urdf";
export function fileProblem(file: File) {
  if (!file.size || file.size > limit) return "Choose a non-empty file up to 3 MiB.";
  if (!/^[a-z0-9_() -][a-z0-9_(). -]{0,118}\.[a-z0-9]+$/i.test(file.name) ||
      !extensions.split(",").includes(file.name.slice(file.name.lastIndexOf(".")).toLowerCase()))
    return "Use a short, simple filename and a supported image, log or configuration format.";
}
