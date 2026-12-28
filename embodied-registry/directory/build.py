import zipfile,json,pathlib
root=pathlib.Path(__file__).resolve().parent/'knownrobot'
plugin=json.loads((root/'plugin.json').read_text())
server=json.loads((root/'mcp.json').read_text())
del plugin['$schema'],server['$schema']
plugin['mcpServers']='./.mcp.json'
ext=plugin['extensions']['com.openai']
plugin['interface']=ext.pop('interface')
plugin['interface']['shortDescription']='Compare policies and datasets'
sv=server['mcpServers']['knownrobot']
del sv['type'],sv['extensions']['com.openai']['auth']['client']['tokenEndpointAuthMethod']
with zipfile.ZipFile(root.parent/'KnownRobot.zip','w',zipfile.ZIP_DEFLATED) as z:
 z.writestr('.codex-plugin/plugin.json',json.dumps(plugin,indent=2))
 z.writestr('.mcp.json',json.dumps(server,indent=2))
 z.write(root/'assets/knownrobot.png','assets/knownrobot.png')
with zipfile.ZipFile(root.parent/'KnownRobot.zip') as z:assert not z.testzip();print(z.namelist())
