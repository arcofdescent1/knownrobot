import {acceptableCallback,clientId,privateHeaders} from "@/lib/mcp-auth";
export async function POST(req:Request){
 if(Number(req.headers.get("content-length")||0)>8192||!req.headers.get("content-type")?.startsWith("application/json"))return new Response(null,{status:400});
 const payload=await req.json().catch(()=>null);
 const list=payload?.redirect_uris;
 if(!Array.isArray(list)||list.length!==1||typeof list[0]!=="string"||!acceptableCallback(list[0])||(payload.token_endpoint_auth_method&&payload.token_endpoint_auth_method!=="none"))
  return Response.json({error:"invalid_client_metadata",error_description:"Register one approved hosted HTTPS callback or a high-port loopback HTTP callback and use token_endpoint_auth_method none."},{status:400});
 return Response.json({client_id:clientId(list[0]),redirect_uris:list,token_endpoint_auth_method:"none",grant_types:["authorization_code","refresh_token"],response_types:["code"]},{status:201,headers:privateHeaders});
}
