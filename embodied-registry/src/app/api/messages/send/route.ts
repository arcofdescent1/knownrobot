import { sendDirectMessage } from "@/app/community-actions";
import { initialCommunityState } from "@/lib/community-contract";

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin" ||
      !request.headers.get("content-type")?.startsWith("multipart/form-data;")) {
    return new Response(null, { status: 403 });
  }
  const length = Number(request.headers.get("content-length"));
  if (!length || length > 4*1024*1024) return new Response(null,{status:413});
  const form = await request.formData();
  return Response.json(await sendDirectMessage(initialCommunityState, form), {
    headers: { "Cache-Control":"no-store" }
  });
}
