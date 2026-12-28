"""Rebuild site evidence offline without repacking or refreshing the snapshot."""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from extract import extract
from refresh import DATA, previous, read, require


def enrich(pdf, doc, rows):
    source = extract(pdf)
    for key in ('reg', 'lang', 'sha256', 'pages'):
        require(source[key] == doc[key], f'{pdf.name}: wrong {key}')
    # The digest binds the complete PDF including the registration header
    # (which has a duplicated prefix in I218). Check table positions as well.
    def tables(items):
        return [r[:4] for r in items if r[2]]
    require(tables(source['rows']) == tables(rows), f'{pdf.name}: table extraction changed')
    return {**doc, 'siteLegend': source['siteLegend'],
            'siteMerged': source.get('siteMerged', [])}


def save_manifest(path, original, enriched):
    def metadata(item):
        return {k:v for k,v in item.items() if k not in ('siteLegend','siteMerged')}

    require(read(path) == original, 'Manifest changed during extraction')
    require(len(enriched) == len(original['documents']), 'Missing editions')
    result = dict(original, documents=[])
    for doc, new in zip(original['documents'], enriched, strict=True):
        require(metadata(new) == metadata(doc), 'Unexpected metadata change')
        updated = dict(doc, siteLegend=new['siteLegend'])
        if new['siteMerged']:
            updated['siteMerged'] = new['siteMerged']
        else:
            updated.pop('siteMerged', None)
        result['documents'].append(updated)
    pending = path.with_suffix('.tmp')
    pending.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':'))+'\n')
    pending.replace(path)


def main(folder):
    path = DATA / 'manifest.json'
    original = read(path)
    prior = previous(DATA)
    with ProcessPoolExecutor(max_workers=3) as pool:
        jobs = [pool.submit(enrich, folder / f'{reg}-{lang}.pdf', doc, rows)
                for (reg,lang),(doc,rows) in prior.items()]
        enriched = [job.result() for job in jobs]
    save_manifest(path, original, enriched)
    print(len(enriched), 'verified editions,',
          sum(bool(d['siteLegend']) for d in enriched), 'with recognised keys')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
