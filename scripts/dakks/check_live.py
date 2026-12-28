"""Check the exact production snapshot and MCP after a Pages deployment."""
import json
from pathlib import Path
import subprocess
import time


def fetch(path, body=None):
    cmd = ['curl', '-fsS', '--max-time', '20', 'https://techcodex.org/' + path]
    if body:
        cmd += ['-H', 'Content-Type: application/json', '-d', json.dumps(body)]
    return json.loads(subprocess.check_output(cmd))


def matches(summary, history, feed, dataset):
    # Feed "recent" is a count. The section uses "recent" for the actual items.
    return (all(feed.get(k) == v for k, v in summary.items())
            and all(dataset.get(k) == v for k, v in summary.items() if k != 'recent')
            and feed.get('changes') == history
            and dataset.get('recent') == history[:50]
            and len(history[:50]) == summary['recent'])


def verify():
    expected = json.loads(Path('data/dakks/summary.json').read_text())
    history = json.loads(Path('data/dakks/changes.json').read_text())
    request = dict(jsonrpc='2.0', id=1, method='tools/call', params=dict(
        name='get_section', arguments=dict(module='de-dakks-scopes', section='changes')))
    for attempt in range(30):
        try:
            feed = fetch('dakks-data/changes.json')
            data = fetch('mcp', request)['result']['structuredContent']['dataset']
            if matches(expected, history, feed, data):
                request2=dict(jsonrpc='2.0', id=2, method='tools/call', params=dict(
                    name='find_accredited_companies',arguments=dict(country='DE',standard='ISO 17025',limit=1)))
                de=fetch('mcp',request2)['result']['structuredContent']
                if de['checkedAt']!=expected['checkedAt'] or not de['results']:
                    raise ValueError('Search results stale')
                print('Published' , expected['checkedAt'])
                return
        except (KeyError, ValueError, subprocess.CalledProcessError):
            pass
        time.sleep(20)
    raise SystemExit('Pages did not serve the expected feed and MCP snapshot')


if __name__ == '__main__':
    verify()
