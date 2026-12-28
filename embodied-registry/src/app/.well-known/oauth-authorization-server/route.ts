import {base,scopes} from "@/lib/mcp-auth";
export function GET(){
 return Response.json({issuer:base,authorization_response_iss_parameter_supported:true,authorization_endpoint:base+"/oauth/authorize",token_endpoint:base+"/oauth/token",registration_endpoint:base+"/oauth/register",response_types_supported:["code"],grant_types_supported:["authorization_code","refresh_token"],code_challenge_methods_supported:["S256"],token_endpoint_auth_methods_supported:["none"],scopes_supported:scopes});
}
