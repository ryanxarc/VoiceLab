#!/usr/bin/env python3
"""Builds docs/guide.html from docs/GUIDE.md (a small Markdown subset, no dependencies).
Run:  python3 tools/build_guide.py"""
import html, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'docs', 'GUIDE.md')
OUT = os.path.join(ROOT, 'docs', 'guide.html')


def slug(text):
    t = re.sub(r'<[^>]+>', '', text).lower()
    t = re.sub(r'[^\w\s-]', '', t)
    return re.sub(r'\s', '-', t.strip())


def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r'!\[([^\]]*)\]\(([^)]+)\)', lambda m: f'<img src="{m.group(2)}" alt="{html.escape(m.group(1), quote=True)}" loading="lazy">', s)
    s = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', lambda m: f'<a href="{m.group(2)}"' + (' target="_blank" rel="noopener noreferrer"' if m.group(2).startswith('http') else '') + f'>{m.group(1)}</a>', s)
    s = re.sub(r'`([^`]+)`', r'<code>\1</code>', s)
    s = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'(?<![*\w])\*([^*\n]+)\*(?![*\w])', r'<em>\1</em>', s)
    return s


def convert(md):
    lines = md.split('\n'); out = []; i = 0
    while i < len(lines):
        ln = lines[i]
        if not ln.strip():
            i += 1; continue
        if ln.strip() == '---':
            out.append('<hr>'); i += 1; continue
        m = re.match(r'^(#{1,4})\s+(.*)$', ln)
        if m:
            n = len(m.group(1)); t = inline(m.group(2))
            out.append(f'<h{n} id="{slug(m.group(2))}">{t}</h{n}>'); i += 1; continue
        if ln.lstrip().startswith('|') and i + 1 < len(lines) and re.match(r'^\s*\|[\s:|-]+\|\s*$', lines[i + 1]):
            head = [c.strip() for c in ln.strip().strip('|').split('|')]; i += 2; rows = []
            while i < len(lines) and lines[i].lstrip().startswith('|'):
                rows.append([c.strip() for c in lines[i].strip().strip('|').split('|')]); i += 1
            out.append('<div class="tw"><table><thead><tr>' + ''.join(f'<th>{inline(c)}</th>' for c in head) + '</tr></thead><tbody>' +
                       ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>' for r in rows) + '</tbody></table></div>')
            continue
        m = re.match(r'^(\s*)([-*]|\d+\.)\s+(.*)$', ln)
        if m:
            ordered = m.group(2)[0].isdigit(); items = []
            while i < len(lines):
                mm = re.match(r'^(\s*)([-*]|\d+\.)\s+(.*)$', lines[i])
                if not mm or mm.group(2)[0].isdigit() != ordered: break
                item = mm.group(3); i += 1
                while i < len(lines) and lines[i].startswith('   ') and lines[i].strip() and not re.match(r'^\s*([-*]|\d+\.)\s', lines[i]):
                    item += ' ' + lines[i].strip(); i += 1
                items.append(item)
            tag = 'ol' if ordered else 'ul'
            out.append(f'<{tag}>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + f'</{tag}>'); continue
        para = [ln.strip()]; i += 1
        while i < len(lines) and lines[i].strip() and not re.match(r'^(#{1,4}\s|\s*([-*]|\d+\.)\s|\||---)', lines[i]):
            para.append(lines[i].strip()); i += 1
        text = ' '.join(para)
        if re.match(r'^!\[[^\]]*\]\([^)]+\)$', text):
            m2 = re.match(r'^!\[([^\]]*)\]\(([^)]+)\)$', text)
            out.append(f'<figure><img src="{m2.group(2)}" alt="{html.escape(m2.group(1), quote=True)}" loading="lazy"><figcaption>{html.escape(m2.group(1))}</figcaption></figure>')
        else:
            out.append(f'<p>{inline(text)}</p>')
    return '\n'.join(out)


CSS = '''
:root{color-scheme:dark;--bg:#120f26;--card:#1d1840;--line:#3a3270;--ink:#f3f0ff;--mute:#a9a3d4;--blue:#5bcefa;--pink:#f5a9b8}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,Ubuntu,sans-serif}
.bar{position:sticky;top:0;z-index:5;background:rgba(18,15,38,.92);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);padding:10px 18px;display:flex;gap:16px;align-items:center}
.bar a{color:var(--blue);font-weight:700;text-decoration:none}.bar span{color:var(--mute);margin-left:auto;font-size:.9rem}
main{max-width:880px;margin:0 auto;padding:28px 20px 80px}
h1{font-size:2.2rem;margin:.2em 0 .4em;background:linear-gradient(90deg,var(--blue),var(--pink));-webkit-background-clip:text;background-clip:text;color:transparent}
h2{font-size:1.6rem;margin:2.2em 0 .5em;padding-top:.4em;border-top:1px solid var(--line)}h3{font-size:1.2rem;margin:1.6em 0 .3em;color:var(--blue)}
h1,h2,h3{line-height:1.25;scroll-margin-top:70px}
p,li{color:#e4e0fa}a{color:var(--blue)}ul,ol{padding-left:1.4em}li{margin:.3em 0}
code{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:1px 6px;font-size:.92em;color:var(--pink)}
hr{border:0;border-top:1px solid var(--line);margin:2em 0}hr+h2{border-top:0;margin-top:.6em}
img{max-width:100%;height:auto;border-radius:14px;border:1px solid var(--line);display:block;margin:14px 0}
figure{margin:14px 0}figure img{margin:0}figcaption{color:var(--mute);font-size:.85rem;margin-top:6px}
.tw{overflow-x:auto;margin:14px 0}table{border-collapse:collapse;width:100%;font-size:.95rem}
th,td{border:1px solid var(--line);padding:8px 12px;text-align:left;vertical-align:top}th{background:var(--card);color:var(--blue)}
strong{color:#fff}
@media print{.bar{display:none}body{background:#fff;color:#000}p,li{color:#000}h1{color:#000;background:none}img{border-color:#999}}
'''


def main():
    md = open(SRC, encoding='utf-8').read()
    body = convert(md)
    page = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Voicelab User Guide</title><style>{CSS}</style></head>
<body><div class="bar"><a href="/">&larr; Back to Voicelab</a><span>User guide</span></div>
<main>
{body}
</main></body></html>
'''
    open(OUT, 'w', encoding='utf-8').write(page)
    print('wrote', OUT, len(page), 'bytes')


if __name__ == '__main__':
    main()
