export function safeReturn(value: unknown, fallback="/dashboard") {
  if(typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\t\r\n]/.test(value)) return fallback;
  const target = new URL(value, "https://knownrobot.com");
  if(target.origin !== "https://knownrobot.com" || target.pathname.startsWith("//")) return fallback;
  return target.pathname+target.search+target.hash;
}
