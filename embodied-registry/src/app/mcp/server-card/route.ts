export function GET(){
 return Response.json({
  "$schema": "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
  "name": "io.github.arcofdescent1/knownrobot",
  "title": "KnownRobot",
  "description": "Inspect LeRobot policies and datasets, compare pinned metadata and search public robotics evidence.",
  "version": "1.0.0",
  "websiteUrl": "https://knownrobot.com/developers/mcp",
  "remotes": [
    {
      "type": "streamable-http",
      "url": "https://knownrobot.com/mcp",
      "supportedProtocolVersions": [
        "2025-11-25",
        "2025-06-18",
        "2025-03-26"
      ]
    }
  ]
},{headers:{"Content-Type":"application/mcp-server-card+json","Access-Control-Allow-Origin":"*"}});
}
