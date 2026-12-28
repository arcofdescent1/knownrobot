import {base,resource,scopes} from "@/lib/mcp-auth";
export function GET(){return Response.json({resource,authorization_servers:[base],scopes_supported:scopes,bearer_methods_supported:["header"],resource_documentation:base+"/developers/mcp#account"})}
