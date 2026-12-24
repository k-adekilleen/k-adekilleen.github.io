#!/usr/bin/env python3
"""Turn one text file into a page on the site: an article, a study or a tool.

    python3 tools/build_brief.py DRAFT.md --preview OUT_DIR   build outside the site, flags allowed
    python3 tools/build_brief.py DRAFT.md --publish           write briefs/SLUG.html, then update
                                                              the Work list and sitemap.xml

--publish refuses to run while the draft still holds a [[flag]], cites a source
that isn't listed, lists a source without a link, or breaks a rule in tools/BRIEFS.md
(margin notes, em dashes, a missing "What to keep in mind", an unknown type).
"""
import argparse, datetime, html, json, math, re, shutil, struct, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://kadekilleen.com'
CSS_VERSION = '51'
TYPES = ('Tool', 'Article', 'Study')
MAX_WORDS = 500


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
    for key in ('title', 'slug', 'date', 'type', 'topic', 'picture', 'summary'):
        if not meta.get(key):
            sys.exit(f'{path}: the header needs "{key}"')
    if not re.fullmatch(r'[a-z0-9-]+', meta['slug']):
        sys.exit(f'{path}: slug may only use a-z, 0-9 and hyphens')
    if meta['type'] not in TYPES:
        sys.exit(f'{path}: type must be one of {", ".join(TYPES)}')
    datetime.date.fromisoformat(meta['date'])
    return meta, m.group(2)


def blocks(body):
    """Yield (kind, value): h2, p, list, chart, image, video, note, sources."""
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
            elif chunk.startswith('- '):
                yield 'list', [' '.join(i.split()) for i in re.split(r'\n?^- ', chunk, flags=re.M) if i.strip()]
            elif m := re.match(r'!\[(.+?)\]\(([\w.-]+\.mp4)\)\s*(.*)', chunk, re.S):
                yield 'video', (m.group(1), m.group(2), ' '.join(m.group(3).split()))
            elif m := re.match(r'!\[(.+?)\]\(([\w.-]+)\)\s*(.*)', chunk, re.S):
                yield 'image', (m.group(1), m.group(2), ' '.join(m.group(3).split()))
            elif re.match(r'\d+\. ', chunk):
                yield 'sources', [re.sub(r'^\d+\. ', '', l) for l in chunk.splitlines()]
            else:
                yield 'p', ' '.join(chunk.splitlines())


def inline(text):
    t = html.escape(text, quote=False).replace("'", '&rsquo;')
    t = re.sub(r'\[\[(.+?)\]\]', r'<mark class="flag">\1</mark>', t)
    t = re.sub(r'\[([^\]]+)\]\((https?://[^)\s]+)\)', r'<a href="\2" target="_blank" rel="noopener noreferrer">\1</a>', t)
    t = re.sub(r'\[([^\]]+)\]\((/[^)\s]*)\)', r'<a href="\2">\1</a>', t)
    t = re.sub(r'\s*\[(\d+)\]', r'<sup><a href="#source-\1" aria-label="Source \1">\1</a></sup>', t)
    t = re.sub(r'(?<![\w/="-])([A-Z]{1,3}-\d+\w*)(?![^<]*")', r'<span class="nowrap">\1</span>', t)  # keep T-90M on one line
    return re.sub(r'\*([^*]+)\*', r'<em>\1</em>', t)


# ---------- charts ----------
# Plain HTML and CSS, so labels stay readable at any width.

def scale(axis):
    lo, hi, log = axis['min'], axis['max'], axis.get('log', False)
    f = math.log10 if log else float
    return lambda v: round((f(v) - f(lo)) / (f(hi) - f(lo)) * 100, 2)


def edge(p):
    return ' at-start' if p <= 4 else ' at-end' if p >= 95 else ''


def x_axis(axis, pos):
    grid = ''.join(f'<i class="grid" style="left:{pos(v)}%"></i>' for v, _ in axis['ticks'])
    ticks = ''.join(f'<span class="tick{edge(pos(v))}{" minor" if t in axis.get("minor", []) else ""}" style="left:{pos(v)}%">{html.escape(t)}</span>' for v, t in axis['ticks'])
    return grid, f'<div class="ticks" aria-hidden="true">{ticks}</div>'


def rows_chart(c):
    pos, out = scale(c['axis']), []
    for r in c['rows']:
        if c['type'] == 'range':
            a, b = pos(r['from']), pos(r['to'])
            mark = f'<b class="ink" style="left:{a}%;width:{round(b - a, 2)}%"></b>'
        elif c['type'] == 'timeline':
            mark = f'<i class="link faint" style="left:0;width:100%"></i><b class="dot{" open" if r.get("open") else ""}" style="left:{pos(r["value"])}%"></b>'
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
    if c['type'] in ('pairs', 'timeline'):
        key = (f'<p class="key"><span><b class="dot open"></b>{html.escape(c["key"][0])}</span>'
               f'<span><b class="dot"></b>{html.escape(c["key"][1])}</span></p>')
    return f'{key}<div class="plot rows">{grid}{"".join(out)}</div>{ticks}'


def scatter_chart(c):
    px, py = scale(c['x']), scale(c['y'])
    grid = ''.join(f'<i class="grid" style="left:{px(v)}%"></i>' for v, _ in c['x']['ticks'])
    grid += ''.join(f'<i class="grid across" style="bottom:{py(v)}%"></i><span class="ytick" style="bottom:{py(v)}%">{html.escape(t)}</span>'
                    for v, t in c['y']['ticks'])
    if 'diagonal' in c:  # line where both measures agree, from one value to another
        a, b = c['diagonal']
        grid += (f'<svg class="diagonal" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'
                 f'<line x1="{px(a)}" y1="{100 - py(a)}" x2="{px(b)}" y2="{100 - py(b)}"/></svg>')
    dots = ''
    for p in c['points']:
        name = f'<span class="name {p.get("side", "right")}{" minor" if p.get("minor") else ""}">{html.escape(p["label"])}</span>' if p.get('show') else ''
        dots += f'<b class="dot" title="{html.escape(p["label"])}" style="left:{px(p["x"])}%;bottom:{py(p["y"])}%">{name}</b>'
    _, ticks = x_axis(c['x'], px)
    return (f'<p class="axis-name">{html.escape(c["y"]["name"])}</p><div class="plot scatter" role="img" aria-label="{html.escape(c["alt"])}">{grid}{dots}</div>'
            f'{ticks}<p class="axis-name end">{html.escape(c["x"]["name"])}</p>')


def intervals_chart(c):
    """One thin row per item: a dot for the estimate, a line for its uncertainty.
    With `actual` on the rows, the estimate becomes an open dot and the solid one is what happened."""
    pos, out = scale(c['axis']), []
    for r in c['rows']:
        a, b = pos(r['from']), pos(r['to'])
        dots = f'<b class="dot" style="left:{pos(r["value"])}%"></b>'
        if 'actual' in r:
            dots = f'<b class="dot open" style="left:{pos(r["value"])}%"></b><b class="dot" style="left:{pos(r["actual"])}%"></b>'
        out.append(f'<div class="thin"><span>{html.escape(r["label"])}</span><div class="track"><i class="link" style="left:{a}%;width:{round(b - a, 2)}%"></i>'
                   f'{dots}</div><span class="value">{html.escape(r["text"])}</span></div>')
    grid, ticks = x_axis(c['axis'], pos)
    head = f'<div class="thin head"><span></span><span></span><span class="value">{html.escape(c["column"])}</span></div>'
    key = ''
    if 'key' in c:
        key = (f'<p class="key"><span><b class="dot open"></b>{html.escape(c["key"][0])}</span>'
               f'<span><b class="dot"></b>{html.escape(c["key"][1])}</span></p>')
    body = (f'{key}<div class="plot thins">{head}<div class="thin-grid">{grid}</div>{"".join(out)}</div><div class="thin"><span></span>{ticks}<span></span></div>')
    return f'<div class="long-names">{body}</div>' if c.get('long_names') else body


def field_chart(c):
    """Every unit as a dot, with the first few inked. A wide and a tall grid, so it works on phones."""
    out = ''
    for cls, cols in (('wide', c['columns']), ('tall', c['columns_phone'])):
        rows = math.ceil(c['total'] / cols)
        left = c['total'] - cols * (rows - 1)
        k = html.escape(c['id']) + '-' + cls
        inked = ''.join(f'<circle cx="{i % cols + .5}" cy="{i // cols + .5}" r=".46"/>' for i in range(c['inked']))
        out += (f'<svg class="{cls}" viewBox="0 0 {cols} {rows}" aria-hidden="true"><pattern id="{k}" width="1" height="1" patternUnits="userSpaceOnUse">'
                f'<circle cx=".5" cy=".5" r=".3"/></pattern><path class="rest" fill="url(#{k})" d="M0 0H{cols}V{rows - 1}H{left}V{rows}H0Z"/>'
                f'<g class="inked">{inked}</g></svg>')
    key = f'<p class="key"><span><b class="dot"></b>{html.escape(c["key"][0])}</span><span><b class="dot faint"></b>{html.escape(c["key"][1])}</span></p>'
    return f'{key}<div class="field" role="img" aria-label="{html.escape(c["alt"])}">{out}</div>'


CAR = ('<path d="M0 3h5v14H0zM50 1h6v18h-6zM5 8l8-3h14l10 3h13v4H37l-10 3H13l-8-3z"/>'
       '<path d="M7 0h9v5H7zM7 15h9v5H7zM38 1h8v4.5h-8zM38 14.5h8V19h-8z"/>')


def track_chart(c):
    """Cars on parallel lanes, drawn to scale (a Formula 1 car is about 5.6 m long)."""
    pos, out = scale(c['axis']), ''
    length = round(c['car'] / (c['axis']['max'] - c['axis']['min']) * 100, 2)
    for r in c['rows']:
        side = r.get('side') or ('right' if r['value'] < 0 or r.get('ghost') else 'left')
        out += (f'<div class="lane"><span class="racer {side}{" ghost" if r.get("ghost") else ""}" style="left:{pos(r["value"])}%;width:{length}%">'
                f'<svg viewBox="0 0 56 20" aria-hidden="true">{CAR}</svg><span class="name">{html.escape(r["label"])} <em>{html.escape(r["text"])}</em></span></span></div>')
    grid, ticks = x_axis(c['axis'], pos)
    return f'<div class="plot lanes">{grid}{out}</div>{ticks}'


def lines_chart(c):
    """Small panels, one per item, with everyone else drawn faintly behind."""
    lo, hi, xs = c['y']['min'], c['y']['max'], c['x']
    def path(vals):
        pts = [(round(i / (len(xs) - 1) * 100, 2), round((hi - v) / (hi - lo) * 100, 2)) for i, v in enumerate(vals) if v is not None]
        return 'M' + 'L'.join(f'{x} {y}' for x, y in pts)
    out = ''
    for r in c['rows']:
        ghosts = ''.join(f'<path class="ghost" d="{path(o["values"])}"/>' for o in c['rows'] if o is not r)
        zero = round((hi - 0) / (hi - lo) * 100, 2)
        last = round((r['values'][-1] - lo) / (hi - lo) * 100, 2)
        out += (f'<div class="panel"><p><span>{html.escape(r["label"])}</span><span class="value">{html.escape(r["text"])}</span></p>'
                f'<div class="panel-plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="zero" d="M0 {zero}H100"/>{ghosts}<path d="{path(r["values"])}"/></svg>'
                f'<b class="dot" style="left:100%;bottom:{last}%"></b></div><div class="panel-x"><span>{xs[0]}</span><span>{xs[-1]}</span></div></div>')
    return f'<div class="panels{" pair" if len(c["rows"]) == 2 else ""}">{out}</div>'


def map_chart(c, folder):
    out = ''.join(f'<b class="dot" style="left:{p["left"]}%;top:{p["top"]}%"><span class="name {p["side"]}"><strong>{html.escape(p["label"])}</strong><br>{html.escape(p["text"])}</span></b>'
                  for p in c['points'])
    return f'<div class="map"><img src="{folder}/{c["image"]}" alt="{html.escape(c["alt"])}" loading="lazy">{out}</div>'


def chart(c, folder, hero=False):
    draw = {'scatter': scatter_chart, 'intervals': intervals_chart, 'field': field_chart, 'track': track_chart, 'lines': lines_chart}
    body = map_chart(c, folder) if c['type'] == 'map' else draw.get(c['type'], rows_chart)(c)
    return (f'<figure class="chart {c["type"]}-chart{" hero" if hero else ""}"><h3 class="chart-title">{inline(c["title"])}</h3>'
            f'{body}<figcaption>{inline(c["caption"])}</figcaption></figure>')


def image(value, folder, source, cls="photo"):
    """A printed-ink picture. Width and height come from the PNG so the page doesn't jump."""
    alt, name, caption = value
    w, h = struct.unpack('>II', (source / name).read_bytes()[16:24])
    lazy = '' if cls == 'cover' else ' loading="lazy"'
    return (f'<figure class="{cls}"><img src="{folder}/{name}" width="{w}" height="{h}" alt="{html.escape(alt)}"{lazy}>'
            f'<figcaption>{inline(caption)}</figcaption></figure>')


def video(value, folder, source):
    """A silent recording. NAME.jpg is the still; NAME-phone.mp4 and NAME-phone.jpg are a closer crop for phones."""
    alt, name, caption = value
    stem = Path(name).stem
    phone = (source / f'{stem}-phone.mp4').exists()
    small = f'<source src="{folder}/{stem}-phone.mp4" type="video/mp4" media="(max-width: 600px)">' if phone else ''
    attr = f' data-phone-poster="{folder}/{stem}-phone.jpg"' if phone else ''
    return (f'<figure class="demo"><video controls muted loop playsinline preload="metadata" poster="{folder}/{stem}.jpg"{attr} aria-label="{html.escape(alt)}">'
            f'{small}<source src="{folder}/{name}" type="video/mp4"></video><figcaption>{inline(caption)}</figcaption></figure>')


# ---------- page ----------

def month(meta, style):
    return datetime.date.fromisoformat(meta['date']).strftime(style)


def article(meta, body, source):
    folder = f'/assets/briefs/{meta["slug"]}'
    items = list(blocks(body))
    first = next((i for i, (k, _) in enumerate(items) if k == 'h2'), len(items))
    opening, rest = items[:first], items[first:]
    lede = ''.join(f'<p>{inline(v)}</p>' for k, v in opening if k == 'p')
    cover = ''.join(image(v, folder, source, 'cover') for k, v in opening if k == 'image')
    demo = ''.join(video(v, folder, source) for k, v in opening if k == 'video')
    hero = ''.join(chart(v, folder, hero=True) for k, v in opening if k == 'chart')
    tool = ''
    if meta.get('tool'):
        tool = (f'<p class="open-tool"><a href="{html.escape(meta["tool"])}">Open the tool</a>'
                '<span>Works best on a computer</span></p>')
    text, sources = [], []
    for k, v in rest:
        if k == 'h2':
            text.append(f'<h2>{inline(v)}</h2>')
        elif k == 'p':
            text.append(f'<p>{inline(v)}</p>')
        elif k == 'list':
            text.append('<ul>' + ''.join(f'<li>{inline(i)}</li>' for i in v) + '</ul>')
        elif k == 'chart':
            text.append(chart(v, folder))
        elif k == 'image':
            text.append(image(v, folder, source))
        elif k == 'sources':
            sources = v
    src = ''
    if sources:
        src = '<h2>Sources</h2><ol class="sources">' + ''.join(f'<li id="source-{i}">{inline(s)}</li>' for i, s in enumerate(sources, 1)) + '</ol>'
    head = f'''<a class="back" href="/projects">&larr; Work</a>
                    <h1>{inline(meta["title"])}</h1>
                    <p class="brief-meta">{meta["type"]} &middot; {html.escape(meta["topic"])} &middot; Updated {month(meta, "%B %Y")}</p>'''
    if demo:
        top = f'''<div class="brief-head">
                    {head}
            </div>
            {demo}
            <div class="brief-lede">{lede}{tool}</div>'''
    else:
        top = f'''<div class="brief-open">
                <div class="brief-lede">
                    {head}
                    {lede}{tool}
                </div>
                {cover}
            </div>'''
    return f'''<article class="brief">
            {top}{hero}
            <div class="brief-body">
                <div class="brief-text">{"".join(text)}{src}</div>
            </div>
        </article>'''


def page(meta, body, source):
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
    return re.sub(r'<main id="main".*?</main>', lambda _: f'<main id="main" class="brief-main">\n        {article(meta, body, source)}\n    </main>', shell, flags=re.S)


def listing(meta):
    return f'''<li data-brief="{meta["slug"]}">
                    <a href="/briefs/{meta["slug"]}">
                        <img src="/assets/briefs/{meta["slug"]}/{meta["picture"]}" alt="" width="104" height="72">
                        <h2 class="work-title">{inline(meta["title"])}</h2>
                        <p class="work-meta">{meta["type"]} &middot; {html.escape(meta["topic"])}</p>
                        <p class="work-date">{month(meta, "%b %Y")}</p>
                    </a>
                </li>'''


def problems(meta, body):
    full, body = body, re.sub(r'```chart\n.*?\n```', '', body, flags=re.S)
    out = [f'unresolved flag: {f}' for f in re.findall(r'\[\[(.+?)\]\]', body + ' '.join(meta.values()))]
    sources = next((v for k, v in blocks(full) if k == 'sources'), [])
    cited = {int(n) for n in re.findall(r'(?<!\[)\[(\d+)\](?!\()', body)}
    out += [f'source {n} is cited but not listed' for n in sorted(cited) if n > len(sources)]
    out += [f'source {i} is listed but never cited' for i in range(1, len(sources) + 1) if i not in cited]
    out += [f'source {i} has no link' for i, s in enumerate(sources, 1) if '](http' not in s]
    kinds = list(blocks(full))
    headings = [v for k, v in kinds if k == 'h2']
    if any(k == 'note' for k, _ in kinds):
        out.append('margin notes are not used: move what matters into "What to keep in mind"')
    if '\u2014' in full + ' '.join(meta.values()):
        out.append('em dash found: use a period or a comma')
    if 'What to keep in mind' not in headings:
        out.append('missing the section "What to keep in mind"')
    words = sum(len(t.split()) for k, v in kinds if k in ('p', 'list') for t in ([v] if k == 'p' else v))
    if words > MAX_WORDS:
        out.append(f'{words} words of text: cut to {MAX_WORDS} or fewer')
    return out


def publish(meta, body, source):
    used = [meta['picture']] + [v[1] for k, v in blocks(body) if k == 'image'] + [v['image'] for k, v in blocks(body) if k == 'chart' and v['type'] == 'map']
    for k, v in blocks(body):
        if k == 'video':
            stem = Path(v[1]).stem
            used += [f'{stem}.mp4', f'{stem}.jpg'] + [f for f in (f'{stem}-phone.mp4', f'{stem}-phone.jpg') if (source / f).exists()]
    folder = ROOT / 'assets' / 'briefs' / meta['slug']
    if used:
        folder.mkdir(parents=True, exist_ok=True)
        for name in used:
            shutil.copyfile(source / name, folder / name)
    (ROOT / 'briefs').mkdir(exist_ok=True)
    (ROOT / 'briefs' / f'{meta["slug"]}.html').write_text(page(meta, body, source), encoding='utf-8')

    # Work list: replace this page's row, else add it on top.
    path = ROOT / 'projects.html'
    text = path.read_text(encoding='utf-8')
    entries = re.findall(r'<li\b.*?</li>', text, flags=re.S)
    old = next((e for e in entries if f'data-brief="{meta["slug"]}"' in e), None)
    if old:
        text = text.replace(old, listing(meta), 1)
    else:
        text = text.replace('<ul class="work">', f'<ul class="work">\n                {listing(meta)}', 1)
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
    source = Path(args.draft).resolve().parent / 'assets' / meta['slug']
    found = problems(meta, body)
    for p in found:
        print('CHECK:', p)
    if args.publish:
        if found:
            sys.exit('Not published. Fix the lines above first.')
        publish(meta, body, source)
        print(f'Published to briefs/{meta["slug"]}.html')
    else:
        out = Path(args.preview)
        out.mkdir(parents=True, exist_ok=True)
        (out / f'{meta["slug"]}.html').write_text(page(meta, body, source), encoding='utf-8')
        (out / f'{meta["slug"]}.article.html').write_text(article(meta, body, source), encoding='utf-8')
        (out / f'{meta["slug"]}.listing.html').write_text(listing(meta), encoding='utf-8')
        print(f'Preview written to {out}')
