export function GET(){
 return Response.json({specVersion:"1.0",entries:[{identifier:"urn:air:knownrobot.com:mcp:knownrobot",type:"application/mcp-server-card+json",url:"https://knownrobot.com/mcp/server-card"}]},{headers:{"Content-Type":"application/ai-catalog+json","Access-Control-Allow-Origin":"*"}});
}
