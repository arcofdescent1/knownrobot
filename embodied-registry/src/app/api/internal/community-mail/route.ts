import {deliverCommunityMail} from "@/lib/community-mail";
export const maxDuration=60;
export const dynamic="force-dynamic";
export async function POST(){
 // This endpoint accepts no recipient, body or options. The database leases only
 // previously queued opt-in notifications and the provider deduplicates retries.
 return new Response(null,{status:await deliverCommunityMail()?204:503});
}
