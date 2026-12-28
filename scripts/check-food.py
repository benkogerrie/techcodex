"""Recheck the reviewed EU language editions and Dutch decree.

Run from the repository root with Python 3 and lxml. No refresh or publishing
on differences. Never infer that matching files exclude later legislation.
"""
import argparse
import hashlib
import json
import time
from pathlib import Path
from urllib.parse import quote
from urllib.request import Request, urlopen
from lxml import html

PINS = Path(__file__).resolve().parents[1] / 'src/lib/food/editions.json'


def check(key, pin, directory=None):
    lang, identifier = key.split(':')
    nation = pin['format'] == 'decree'
    binary = pin['format'] == 'pdf'
    if directory:
        path = 'sb.html' if nation else lang + identifier + ('.pdf' if binary else '.html')
        data = (directory / path).read_bytes()
    else:
        if nation:
            url = 'https://zoek.officielebekendmakingen.nl/stb-2025-388.html'
            headers = {}
        else:
            url = 'https://publications.europa.eu/resource/celex/' + quote(identifier)
            headers = {'Accept': 'application/pdf' if binary else 'application/xhtml+xml',
                       'Accept-Language': {'EN': 'eng', 'NL': 'nld'}[lang]}
        headers['User-Agent'] = 'TechCodex-source-check/0.2 (+https://techcodex.org)'
        time.sleep(0.8)
        with urlopen(Request(url, headers=headers), timeout=55) as resp:
            data = resp.read(16000000)
    if binary:
        if not data.startswith(b'%PDF'):
            raise ValueError('not a PDF')
    else:
        doc = html.fromstring(data, parser=html.HTMLParser(encoding='UTF-8'))
        if nation:
            # The site's navigation and available formats can change independently.
            lines = [' '.join(p.text_content().split()) for p in doc.xpath('//p|//h2|//h3|//h4')]
            start = lines.index('ARTIKEL I')
            end = lines.index('ARTIKEL VI')
            if end <= start:
                raise ValueError('missing decree boundaries')
            notes = doc.xpath('//*[@class="nota-toelichting"]')
            if len(notes) != 1:
                raise ValueError('explanatory note missing')
            text = ' '.join(lines[start:end+2]) + ' ' + notes[0].text_content()
        else:
            text = doc.text_content()
        data = ' '.join(text.split()).encode('utf-8')
    return hashlib.sha256(data).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--offline', type=Path, help='Directory of publisher responses')
    args = parser.parse_args()
    pins = json.loads(PINS.read_text())
    changed, unreadable = [], []
    for key, pin in pins.items():
        try:
            if check(key, pin, args.offline) != pin['sha256']:
                changed.append(key)
        except Exception as error:
            unreadable.append([key, str(error)])
    print(json.dumps({'checked': len(pins), 'changed': changed, 'unreadable': unreadable}))
    if changed or unreadable:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
