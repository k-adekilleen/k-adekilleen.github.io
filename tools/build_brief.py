#!/usr/bin/env python3
"""Turn a research brief (one text file) into a page on the site.

    python3 tools/build_brief.py DRAFT.md --preview OUT_DIR   build outside the site, flags allowed
    python3 tools/build_brief.py DRAFT.md --publish           write briefs/SLUG.html, then update
                                                              the Projects list and sitemap.xml

--publish refuses to run while the draft still holds a [[flag]], cites a source
that isn't listed, or lists a source without a link. See tools/BRIEFS.md for the format.
"""
import argparse, datetime, html, json, math, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://kadekilleen.com'
CSS_VERSION = '48'


# ---------- reading ----------

def parse(path):
    text = Path(path).read_text(encoding='utf-8')
    m = re.match(r'---\n(.*?)\n---\n(.*)', text, re.S)
    if not m:
        sys.exit(f'{path}: missing the --- header block')
    meta = {}
    for line in m.group(1).splitlines():
        if line.strip():
            key, _, value = line.partition(':')
            meta[key.strip()] = value.strip()
    for key in ('title', 'slug', 'date', 'topic', 'status', 'summary'):
        if not meta.get(key):
            sys.exit(f'{path}: the header needs "{key}"')
    if not re.fullmatch(r'[a-z0-9-]+', meta['slug']):
        sys.exit(f'{path}: slug may only use a-z, 0-9 and hyphens')
    datetime.date.fromisoformat(meta['date'])
    return meta, m.group(2)


def blocks(body):
    """Yield (kind, value): opening, h2, p, chart, note, sources."""
    for part in re.split(r'(```chart\n.*?\n```)', body, flags=re.S):
        if part.startswith('```chart'):
            yield 'chart', json.loads(part[9:-4])
            continue
        for chunk in re.split(r'\n\s*\n', part.strip()):
            chunk = chunk.strip()
            if not chunk:
                continue
            if chunk.startswith('## '):
                yield 'h2', chunk[3:].strip()
            elif chunk.startswith('> '):
                label, _, words = ' '.join(l.lstrip('> ') for l in chunk.splitlines()).partition(':')
                yield 'note', (label.strip(), words.strip())
            elif re.match(r'\d+\. ', chunk):
                yield 'sources', [re.sub(r'^\d+\. ', '', l) for l in chunk.splitlines()]
            else:
                yield 'p', ' '.join(chunk.splitlines())


def inline(text):
    t = html.escape(text, quote=False).replace("'", '&rsquo;')
    t = re.sub(r'\[\[(.+?)\]\]', r'<mark class="flag">\1</mark>', t)
    t = re.sub(r'\[([^\]]+)\]\((https?://[^)\s]+)\)', r'<a href="\2" target="_blank" rel="noopener noreferrer">\1</a>', t)
    t = re.sub(r'\s*\[(\d+)\]', r'<sup><a href="#source-\1" aria-label="Source \1">\1</a></sup>', t)
    return re.sub(r'\*([^*]+)\*', r'<em>\1</em>', t)


# ---------- charts ----------
# Plain HTML and CSS, so labels stay readable at any width.

def scale(axis):
    lo, hi, log = axis['min'], axis['max'], axis.get('log', False)
    f = math.log10 if log else float
    return lambda v: round((f(v) - f(lo)) / (f(hi) - f(lo)) * 100, 2)


def edge(p):
    return ' at-start' if p <= 1 else ' at-end' if p >= 99 else ''


def x_axis(axis, pos):
    grid = ''.join(f'<i class="grid" style="left:{pos(v)}%"></i>' for v, _ in axis['ticks'])
    ticks = ''.join(f'<span class="tick{edge(pos(v))}" style="left:{pos(v)}%">{html.escape(t)}</span>' for v, t in axis['ticks'])
    return grid, f'<div class="ticks" aria-hidden="true">{ticks}</div>'


def rows_chart(c):
    pos, out = scale(c['axis']), []
    for r in c['rows']:
        if c['type'] == 'range':
            a, b = pos(r['from']), pos(r['to'])
            mark = f'<b class="ink" style="left:{a}%;width:{round(b - a, 2)}%"></b>'
        elif c['type'] == 'bars':
            mark = f'<b class="ink" style="left:0;width:{pos(r["value"])}%"></b>'
        else:  # pairs
            a, b = pos(r['a']), pos(r['b'])
            mark = (f'<i class="link" style="left:{min(a, b)}%;width:{round(abs(b - a), 2)}%"></i>'
                    f'<b class="dot open" style="left:{a}%"></b><b class="dot" style="left:{b}%"></b>')
        out.append(f'<div class="row"><p class="row-text"><span>{html.escape(r["label"])}</span>'
                   f'<span class="value">{html.escape(r["text"])}</span></p><div class="track">{mark}</div></div>')
    grid, ticks = x_axis(c['axis'], pos)
    key = ''
    if c['type'] == 'pairs':
        key = (f'<p class="key"><span><b class="dot open"></b>{html.escape(c["key"][0])}</span>'
               f'<span><b class="dot"></b>{html.escape(c["key"][1])}</span></p>')
    return f'{key}<div class="plot rows">{grid}{"".join(out)}</div>{ticks}'


def scatter_chart(c):
    px, py = scale(c['x']), scale(c['y'])
    grid = ''.join(f'<i class="grid" style="left:{px(v)}%"></i>' for v, _ in c['x']['ticks'])
    grid += ''.join(f'<i class="grid across" style="bottom:{py(v)}%"></i><span class="ytick" style="bottom:{py(v)}%">{html.escape(t)}</span>'
                    for v, t in c['y']['ticks'])
    dots = ''
    for p in c['points']:
        name = f'<span class="name {p.get("side", "right")}{" minor" if p.get("minor") else ""}">{html.escape(p["label"])}</span>' if p.get('show') else ''
        dots += f'<b class="dot" title="{html.escape(p["label"])}" style="left:{px(p["x"])}%;bottom:{py(p["y"])}%">{name}</b>'
    _, ticks = x_axis(c['x'], px)
    return (f'<p class="axis-name">{html.escape(c["y"]["name"])}</p><div class="plot scatter" role="img" aria-label="{html.escape(c["alt"])}">{grid}{dots}</div>'
            f'{ticks}<p class="axis-name end">{html.escape(c["x"]["name"])}</p>')


def chart(c, hero=False):
    body = scatter_chart(c) if c['type'] == 'scatter' else rows_chart(c)
    return (f'<figure class="chart{" hero" if hero else ""}"><h3 class="chart-title">{html.escape(c["title"])}</h3>'
            f'{body}<figcaption>{inline(c["caption"])}</figcaption></figure>')


# ---------- page ----------

def article(meta, body):
    items = list(blocks(body))
    first = next(i for i, (k, _) in enumerate(items) if k == 'h2')
    opening, rest = items[:first], items[first:]
    lede = ''.join(f'<p>{inline(v)}</p>' for k, v in opening if k == 'p')
    hero = ''.join(chart(v, hero=True) for k, v in opening if k == 'chart')
    notes = ''.join(f'<div><dt>{inline(a)}</dt><dd>{inline(b)}</dd></div>' for k, v in items if k == 'note' for a, b in [v])
    text, sources = [], []
    for k, v in rest:
        if k == 'h2':
            text.append(f'<h2>{inline(v)}</h2>')
        elif k == 'p':
            text.append(f'<p>{inline(v)}</p>')
        elif k == 'chart':
            text.append(chart(v))
        elif k == 'sources':
            sources = v
    src = ''.join(f'<li id="source-{i}">{inline(s)}</li>' for i, s in enumerate(sources, 1))
    month = datetime.date.fromisoformat(meta['date']).strftime('%B %Y')
    return f'''<article class="brief">
            <div class="brief-open">
                <div class="brief-lede">
                    <a class="back" href="/projects">&larr; Projects</a>
                    <h1>{inline(meta["title"])}</h1>
                    {lede}
                    <p class="brief-meta">{html.escape(meta["topic"])} &middot; {html.escape(meta["status"])} &middot; {month}</p>
                </div>
                {hero}
            </div>
            <div class="brief-body">
                <div class="brief-text">{"".join(text)}
                    <h2>Sources</h2>
                    <ol class="sources">{src}</ol>
                </div>
                <dl class="brief-notes">{notes}</dl>
            </div>
        </article>'''


def page(meta, body):
    """Reuse the header, footer and analytics from projects.html so pages never drift apart."""
    shell = (ROOT / 'projects.html').read_text(encoding='utf-8')
    title, desc = html.escape(meta['title']), html.escape(meta['summary'])
    url = f'{SITE}/briefs/{meta["slug"]}'
    shell = re.sub(r'<title>.*?</title>', lambda _: f'<title>{title} | Kade Killeen</title>', shell)
    for attr, value in (('property="og:type"', 'article'), ('property="og:title"', title), ('name="twitter:title"', title),
                        ('name="description"', desc), ('property="og:description"', desc), ('name="twitter:description"', desc),
                        ('property="og:url"', url)):
        shell, n = re.subn(rf'(<meta {attr} content=")[^"]*', lambda m: m.group(1) + value, shell)
        if n != 1:
            sys.exit(f'projects.html: expected one <meta {attr}>, found {n}')
    shell = re.sub(r'(<link rel="stylesheet" href="/style\.css\?v=\d+">)',
                   lambda m: f'{m.group(1)}\n    <link rel="stylesheet" href="/brief.css?v={CSS_VERSION}">', shell)
    return re.sub(r'<main id="main".*?</main>', lambda _: f'<main id="main" class="brief-main">\n        {article(meta, body)}\n    </main>', shell, flags=re.S)


def listing(meta):
    month = datetime.date.fromisoformat(meta['date']).strftime('%b %Y')
    return f'''<li data-brief="{meta["slug"]}">
                    <span class="when">{month}</span>
                    <div>
                        <h2 class="proj-title"><a href="/briefs/{meta["slug"]}">{inline(meta["title"])}</a></h2>
                        <p class="proj-desc">{inline(meta["summary"])}</p>
                        <p class="proj-meta">{html.escape(meta["topic"])} &middot; {html.escape(meta["status"])}</p>
                    </div>
                </li>'''


def problems(meta, body):
    full, body = body, re.sub(r'```chart\n.*?\n```', '', body, flags=re.S)
    out = [f'unresolved flag: {f}' for f in re.findall(r'\[\[(.+?)\]\]', body + ' '.join(meta.values()))]
    sources = next((v for k, v in blocks(full) if k == 'sources'), [])
    cited = {int(n) for n in re.findall(r'(?<!\[)\[(\d+)\](?!\()', body)}
    out += [f'source {n} is cited but not listed' for n in sorted(cited) if n > len(sources)]
    out += [f'source {i} is listed but never cited' for i in range(1, len(sources) + 1) if i not in cited]
    out += [f'source {i} has no link' for i, s in enumerate(sources, 1) if '](http' not in s]
    return out


def publish(meta, body):
    (ROOT / 'briefs').mkdir(exist_ok=True)
    (ROOT / 'briefs' / f'{meta["slug"]}.html').write_text(page(meta, body), encoding='utf-8')

    # Projects list: replace this brief's entry (or the placeholder it names), else add it on top.
    path = ROOT / 'projects.html'
    text = path.read_text(encoding='utf-8')
    entries = re.findall(r'<li\b.*?</li>', text, flags=re.S)
    old = next((e for e in entries if f'data-brief="{meta["slug"]}"' in e), None)
    if not old and meta.get('replaces'):
        old = next((e for e in entries if meta['replaces'] in e), None)
    if old:
        text = text.replace(old, listing(meta), 1)
    else:
        text = text.replace('<ul class="projects">', f'<ul class="projects">\n                {listing(meta)}', 1)
    path.write_text(text, encoding='utf-8')

    path = ROOT / 'sitemap.xml'
    text = path.read_text(encoding='utf-8')
    loc = f'{SITE}/briefs/{meta["slug"]}'
    text = re.sub(rf'  <url>\s*<loc>{re.escape(loc)}</loc>.*?</url>\n', '', text, flags=re.S)
    entry = f'  <url>\n    <loc>{loc}</loc>\n    <lastmod>{datetime.date.today()}</lastmod>\n    <priority>0.7</priority>\n  </url>\n'
    path.write_text(text.replace('</urlset>', entry + '</urlset>'), encoding='utf-8')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('draft')
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument('--preview', metavar='OUT_DIR')
    mode.add_argument('--publish', action='store_true')
    args = ap.parse_args()
    meta, body = parse(args.draft)
    found = problems(meta, body)
    for p in found:
        print('CHECK:', p)
    if args.publish:
        if found:
            sys.exit('Not published. Fix the lines above first.')
        publish(meta, body)
        print(f'Published to briefs/{meta["slug"]}.html')
    else:
        out = Path(args.preview)
        out.mkdir(parents=True, exist_ok=True)
        (out / f'{meta["slug"]}.html').write_text(page(meta, body), encoding='utf-8')
        (out / f'{meta["slug"]}.article.html').write_text(article(meta, body), encoding='utf-8')
        (out / f'{meta["slug"]}.listing.html').write_text(listing(meta), encoding='utf-8')
        print(f'Preview written to {out}')
