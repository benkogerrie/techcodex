"""Check the exact production snapshot and MCP after a Pages deployment."""
import json, time, subprocess
from pathlib import Path
expected=json.loads(Path('data/rva/summary.json').read_text())
def fetch(path,body=None):
    cmd=['curl','-fsS','--max-time','20','https://techcodex.org/'+path]
    if body:cmd+=['-H','Content-Type: application/json','-d',json.dumps(body)]
    return json.loads(subprocess.check_output(cmd))
for attempt in range(30):
    try:
        feed=fetch('rva-data/changes.json')
        mcp=fetch('mcp',dict(jsonrpc='2.0',id=1,method='tools/call',params=dict(name='get_section',
            arguments=dict(module='nl-rva-scopes',section='changes'))))
        data=mcp['result']['structuredContent']['dataset']
        if all(feed.get(k)==data.get(k)==v for k,v in expected.items()) and feed['changes'][:50]==data['recent']:
            print('Published',expected['checkedAt'])
            break
    except (KeyError,ValueError,subprocess.CalledProcessError):
        pass
    time.sleep(20)
else:raise SystemExit('Pages did not serve the expected feed and MCP snapshot')
