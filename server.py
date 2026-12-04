#!/usr/bin/env python3
"""Voicelab local server: serves the app, keeps data in SQLite, saves recordings to ./recordings.
Standard library only. Listens on 127.0.0.1 so nothing is reachable from other computers."""
import json, os, re, sqlite3, sys, time, mimetypes
import urllib.request, urllib.parse
from contextlib import contextmanager
from datetime import datetime
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote

FROZEN = bool(getattr(sys, 'frozen', False))
# BASE holds the app files (index.html, css, js). When packaged with PyInstaller they live in a temp folder.
BASE = os.path.realpath(getattr(sys, '_MEIPASS', None) or os.path.dirname(os.path.abspath(__file__)))


def user_home():
    """Where your private data lives. From source it stays next to server.py (as before).
    In a packaged app it goes in your user folder, so it survives updates and works in Program Files."""
    env = os.environ.get('VOICELAB_HOME')
    if env:
        return os.path.abspath(env)
    if not FROZEN:
        return BASE
    if sys.platform.startswith('win'):
        root = os.environ.get('APPDATA') or os.path.expanduser('~')
    elif sys.platform == 'darwin':
        root = os.path.expanduser('~/Library/Application Support')
    else:
        root = os.environ.get('XDG_DATA_HOME') or os.path.expanduser('~/.local/share')
    return os.path.join(root, 'Voicelab')


HOME = user_home()
REC = os.path.join(HOME, 'recordings')
DATA = os.path.join(HOME, 'data')
DBP = os.path.join(DATA, 'voicelab.db')
TRACKS = os.path.join(HOME, 'tracks')
PHOTOS = os.path.join(DATA, 'photos')
HOST = '127.0.0.1'
PORT = int(os.environ.get('VOICELAB_PORT', '8742'))
SETTING_KEYS = {'low', 'high', 'res', 'gate', 'boost', 'goal', 'sound', 'unlockAll', 'theme', 'secs', 'units', 'pingOn', 'pingEvery', 'skinNotes', 'skills', 'hrtStart', 'habits', 'shelf', 'range'}
ENTRY_TYPES = {'measure', 'size', 'hair', 'milestone', 'look', 'goal', 'singer'}
TRACK_EXT = {'mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'webm'}
PHOTO_EXT = {'png', 'jpg', 'jpeg', 'webp'}
SAFE_NAME = re.compile(r'^[\w.\-]+$')
mimetypes.add_type('audio/wav', '.wav'); mimetypes.add_type('audio/webm', '.webm'); mimetypes.add_type('audio/ogg', '.ogg'); mimetypes.add_type('audio/mpeg', '.mp3'); mimetypes.add_type('audio/mp4', '.m4a'); mimetypes.add_type('audio/flac', '.flac'); mimetypes.add_type('image/webp', '.webp')

THEMES = [
    ('plum', 'Pride Night', {'bg': '#120f26', 'bg2': '#1a1636', 'card': '#221d46', 'card2': '#2b2557', 'line': '#3b3473', 'line2': '#4a4290', 'blue': '#5bcefa', 'blue-d': '#2f9fcc', 'glow': '#2a2263'}),
    ('ocean', 'Midnight Ocean', {'bg': '#0a1420', 'bg2': '#0f1d2e', 'card': '#14263b', 'card2': '#1a3250', 'line': '#25456b', 'line2': '#31588a', 'blue': '#4fd1c5', 'blue-d': '#2b9a90', 'glow': '#123a5a'}),
    ('forest', 'Forest', {'bg': '#0e1913', 'bg2': '#13241b', 'card': '#19301f', 'card2': '#214029', 'line': '#2f5a3c', 'line2': '#3d7550', 'blue': '#7be0a6', 'blue-d': '#4fb97f', 'glow': '#1c4a33'}),
    ('ember', 'Warm Ember', {'bg': '#1c1210', 'bg2': '#261815', 'card': '#33201b', 'card2': '#432a23', 'line': '#5e3b31', 'line2': '#7a4e41', 'blue': '#ffb454', 'blue-d': '#d98a2b', 'glow': '#5a2e1f'}),
]

SCHEMA = """
CREATE TABLE IF NOT EXISTS profiles(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, pronouns TEXT NOT NULL DEFAULT '',
  aim TEXT NOT NULL DEFAULT 'feminine', notes TEXT NOT NULL DEFAULT '', color TEXT NOT NULL DEFAULT '#5bcefa',
  folder TEXT NOT NULL DEFAULT '', baseline TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS app_meta(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS settings(profile_id INTEGER NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(profile_id,key));
CREATE TABLE IF NOT EXISTS progress(profile_id INTEGER NOT NULL, lesson_id TEXT NOT NULL, stars INTEGER NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY(profile_id,lesson_id));
CREATE TABLE IF NOT EXISTS xp_log(id INTEGER PRIMARY KEY AUTOINCREMENT, profile_id INTEGER NOT NULL DEFAULT 1, ts TEXT NOT NULL, day TEXT NOT NULL, amount INTEGER NOT NULL, source TEXT);
CREATE TABLE IF NOT EXISTS awards(profile_id INTEGER NOT NULL, id TEXT NOT NULL, name TEXT NOT NULL, description TEXT, earned_at TEXT NOT NULL, PRIMARY KEY(profile_id,id));
CREATE TABLE IF NOT EXISTS themes(id TEXT PRIMARY KEY, name TEXT NOT NULL, vars TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY AUTOINCREMENT, profile_id INTEGER NOT NULL, type TEXT NOT NULL, day TEXT NOT NULL, data TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tracks(id INTEGER PRIMARY KEY AUTOINCREMENT, profile_id INTEGER NOT NULL, name TEXT NOT NULL, file TEXT NOT NULL UNIQUE, bytes INTEGER, created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS entries_pt ON entries(profile_id,type,day);
CREATE TABLE IF NOT EXISTS takes(id INTEGER PRIMARY KEY AUTOINCREMENT, profile_id INTEGER NOT NULL DEFAULT 1, ts INTEGER NOT NULL, file TEXT NOT NULL UNIQUE,
  dur REAL, stats TEXT, pts TEXT, zone_lo REAL, zone_hi REAL, res_target REAL, bytes INTEGER);
"""
AIMS = {'feminine': (165, 255), 'androgynous': (135, 185), 'masculine': (85, 145), 'exploring': (100, 250)}


@contextmanager
def db():
    c = sqlite3.connect(DBP, timeout=10)
    c.row_factory = sqlite3.Row
    try:
        yield c
        c.commit()
    finally:
        c.close()


def slugify(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')[:30] or 'profile'


def init():
    os.makedirs(REC, exist_ok=True); os.makedirs(DATA, exist_ok=True); os.makedirs(TRACKS, exist_ok=True); os.makedirs(PHOTOS, exist_ok=True)
    with db() as c:
        c.execute('PRAGMA journal_mode=WAL')
        ver = c.execute('PRAGMA user_version').fetchone()[0]
        if ver == 1:  # v1 had no profiles: everything becomes profile 1
            for t in ('settings', 'progress', 'awards'):
                c.execute(f'ALTER TABLE {t} RENAME TO {t}_v1')
        c.executescript(SCHEMA)
        if ver == 1:
            c.execute('INSERT INTO settings(profile_id,key,value) SELECT 1,key,value FROM settings_v1')
            c.execute('INSERT INTO progress(profile_id,lesson_id,stars,updated_at) SELECT 1,lesson_id,stars,updated_at FROM progress_v1')
            c.execute('INSERT INTO awards(profile_id,id,name,description,earned_at) SELECT 1,id,name,description,earned_at FROM awards_v1')
            for t in ('settings_v1', 'progress_v1', 'awards_v1'):
                c.execute(f'DROP TABLE {t}')
            for t in ('xp_log', 'takes'):
                if 'profile_id' not in [r[1] for r in c.execute(f'PRAGMA table_info({t})')]:
                    c.execute(f'ALTER TABLE {t} ADD COLUMN profile_id INTEGER NOT NULL DEFAULT 1')
        for col, ddl in (('kind', "TEXT NOT NULL DEFAULT 'talk'"), ('song', 'TEXT')):
            if col not in [r[1] for r in c.execute('PRAGMA table_info(takes)')]:
                c.execute(f'ALTER TABLE takes ADD COLUMN {col} {ddl}')
        c.execute('CREATE INDEX IF NOT EXISTS takes_ts ON takes(profile_id,ts)')
        if not c.execute('SELECT 1 FROM profiles').fetchone():
            c.execute("INSERT INTO profiles(id,name,aim,folder,created_at) VALUES(1,'Me','feminine','',?)", (now_iso(),))
        for tid, name, vars_ in THEMES:
            c.execute('INSERT OR IGNORE INTO themes(id,name,vars) VALUES(?,?,?)', (tid, name, json.dumps(vars_)))
        c.execute('PRAGMA user_version=4')


WIKI = 'https://en.wikipedia.org/w/api.php'
VOICE_RE = re.compile(r'\b(coloratura soprano|lyric soprano|dramatic soprano|mezzo-soprano|mezzo soprano|soprano|contralto|countertenor|alto|tenor|baritone|bass-baritone|bass)\b', re.I)
NOTE_RE = re.compile(r'\b([A-G][\u266f\u266d#b]?\d)\s*(?:to|\u2013|\u2014|\u2212|-)\s*([A-G][\u266f\u266d#b]?\d)\b')
CTX_RE = re.compile(r'vocal|voice|range|octave|sing|singer|soprano|contralto|tenor|baritone|mezzo', re.I)


def wiki_get(params):
    url = WIKI + '?' + urllib.parse.urlencode({**params, 'format': 'json', 'formatversion': '2'})
    req = urllib.request.Request(url, headers={'User-Agent': 'Voicelab/1.0 (local voice-training app)'})
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            return json.loads(r.read(3_000_000))
    except Exception:
        raise ApiError(502, 'Could not reach Wikipedia. Check your internet connection.')


def parse_vocal(text):
    """Pull voice-type words and note ranges out of plain article text, with the sentence each came from."""
    out = {'voice': [], 'ranges': [], 'notes': []}
    seen = set()
    for sent in re.split(r'(?<=[.!?])\s+', text.replace('\n', ' ')):
        if not CTX_RE.search(sent):
            continue
        sn = sent.strip()[:280]
        for a, b in NOTE_RE.findall(sent):
            if (a, b) not in seen:
                seen.add((a, b)); out['ranges'].append({'lo': a, 'hi': b, 'sentence': sn})
        vm = [m.lower() for m in VOICE_RE.findall(sent)]
        if vm and re.search(r'vocal|voice|sing|range', sent, re.I):
            for v in vm:
                if v not in out['voice']:
                    out['voice'].append(v)
            if len(out['notes']) < 3 and re.search(r'range|voice|vocal|octave', sent, re.I):
                out['notes'].append(sn)
    out['ranges'] = out['ranges'][:5]
    return out


class ApiError(Exception):
    def __init__(self, code, msg):
        self.code, self.msg = code, msg


def now_iso():
    return datetime.now().astimezone().isoformat(timespec='seconds')


def take_row(r):
    return {'id': r['id'], 'ts': r['ts'], 'file': r['file'], 'dur': r['dur'], 'stats': json.loads(r['stats'] or '{}'),
            'pts': json.loads(r['pts'] or '[]'), 'zone': [r['zone_lo'], r['zone_hi']], 'resT': r['res_target'], 'bytes': r['bytes'],
            'kind': r['kind'] or 'talk', 'song': r['song']}


def safe_under(root, rel, maxparts=2):
    """Absolute path for a file under root (at most maxparts path segments), or None."""
    parts = rel.split('/')
    if not 1 <= len(parts) <= maxparts or any(p in ('.', '..') or p.startswith('.') or not SAFE_NAME.match(p) for p in parts):
        return None
    fp = os.path.realpath(os.path.join(root, *parts))
    return fp if fp.startswith(os.path.realpath(root) + os.sep) else None


def safe_rel(rel):
    return safe_under(REC, rel, 2)


def remove_file(root, rel):
    fp = safe_under(root, rel, 1)
    try:
        if fp:
            os.remove(fp)
    except FileNotFoundError:
        pass


def remove_take(c, row):
    fp = safe_rel(row['file'])
    try:
        if fp:
            os.remove(fp)
            if os.path.dirname(fp) != os.path.realpath(REC):
                try: os.rmdir(os.path.dirname(fp))
                except OSError: pass
    except FileNotFoundError:
        pass
    c.execute('DELETE FROM takes WHERE id=?', (row['id'],))


def profile_json(r, counts=False):
    d = {'id': r['id'], 'name': r['name'], 'pronouns': r['pronouns'], 'aim': r['aim'], 'notes': r['notes'], 'color': r['color'],
         'folder': r['folder'], 'baseline': json.loads(r['baseline']) if r['baseline'] else None, 'created_at': r['created_at']}
    if counts:
        d['takes'] = r['n']; d['bytes'] = r['b']
    return d


class H(BaseHTTPRequestHandler):
    server_version = 'Voicelab'
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    # ---- helpers
    def send_json(self, obj, code=200):
        if getattr(self, '_defer', False):   # API handlers reply only after the DB commit
            self._out = (obj, code)
            return
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(b)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(b)

    def send_err(self, code, msg):
        self.send_json({'error': msg}, code)

    def body_json(self, limit=8_000_000):
        n = int(self.headers.get('Content-Length') or 0)
        if n > limit:
            raise ApiError(413, 'Body too large')
        raw = self.rfile.read(n) if n else b'{}'
        try:
            return json.loads(raw or b'{}')
        except ValueError:
            raise ApiError(400, 'Bad JSON')

    # ---- routing
    def handle_any(self, method):
        try:
            host = (self.headers.get('Host') or '').rsplit(':', 1)[0]
            if host not in ('localhost', '127.0.0.1'):
                return self.send_err(403, 'Bad host')
            u = urlparse(self.path)
            p, q = unquote(u.path), parse_qs(u.query)
            if method != 'GET' and self.headers.get('X-Voicelab') != '1':
                return self.send_err(403, 'Missing header')
            if p.startswith('/api/'):
                return self.api(method, p, q)
            if method != 'GET':
                return self.send_err(405, 'Method not allowed')
            if p.startswith('/recordings/'):
                return self.serve_file(safe_rel(p[len('/recordings/'):]))
            if p.startswith('/tracks/'):
                return self.serve_file(safe_under(TRACKS, p[len('/tracks/'):], 1))
            if p.startswith('/photos/'):
                return self.serve_file(safe_under(PHOTOS, p[len('/photos/'):], 1))
            return self.serve_static(p)
        except ApiError as e:
            self.send_err(e.code, e.msg)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:  # keep the server alive
            try:
                self.send_err(500, str(e))
            except Exception:
                pass

    do_GET = lambda s: s.handle_any('GET')
    do_POST = lambda s: s.handle_any('POST')
    do_PUT = lambda s: s.handle_any('PUT')
    do_DELETE = lambda s: s.handle_any('DELETE')

    # ---- static + recordings
    def serve_static(self, p):
        if p in ('/', '/index.html'):
            rel = 'index.html'
        elif p.startswith('/css/') or p.startswith('/js/') or p.startswith('/docs/'):
            rel = p.lstrip('/')
        elif p in ('/guide', '/guide/'):
            rel = 'docs/guide.html'
        elif p == '/favicon.ico':
            self.send_response(204); self.send_header('Content-Length', '0'); self.end_headers(); return
        else:
            return self.send_err(404, 'Not found')
        fp = os.path.realpath(os.path.join(BASE, rel))
        allowed = [os.path.join(BASE, 'index.html')] if rel == 'index.html' else None
        ok = (fp in allowed) if allowed else any(fp.startswith(os.path.join(BASE, d) + os.sep) for d in ('css', 'js', 'docs'))
        if not ok or not os.path.isfile(fp):
            return self.send_err(404, 'Not found')
        data = open(fp, 'rb').read()
        ct = mimetypes.guess_type(fp)[0] or 'application/octet-stream'
        if ct.startswith('text/') or ct.endswith('javascript'):
            ct += '; charset=utf-8'
        self.send_response(200)
        self.send_header('Content-Type', ct)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-cache')
        self.end_headers()
        self.wfile.write(data)

    def serve_file(self, fp):
        if not fp or not os.path.isfile(fp):
            return self.send_err(404, 'Not found')
        size = os.path.getsize(fp)
        start, end, code = 0, size - 1, 200
        m = re.match(r'bytes=(\d*)-(\d*)$', self.headers.get('Range') or '')
        if m and (m.group(1) or m.group(2)):
            s_, e_ = m.groups()
            if s_:
                start = int(s_); end = int(e_) if e_ else size - 1
            else:
                start = max(0, size - int(e_))
            end = min(end, size - 1)
            if start > end:
                self.send_response(416); self.send_header('Content-Range', f'bytes */{size}'); self.send_header('Content-Length', '0'); self.end_headers(); return
            code = 206
        self.send_response(code)
        self.send_header('Content-Type', mimetypes.guess_type(fp)[0] or 'application/octet-stream')
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Length', str(end - start + 1))
        if code == 206:
            self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Cache-Control', 'no-cache')
        self.end_headers()
        with open(fp, 'rb') as f:
            f.seek(start)
            left = end - start + 1
            while left > 0:
                chunk = f.read(min(65536, left))
                if not chunk:
                    break
                self.wfile.write(chunk)
                left -= len(chunk)

    # ---- API
    def current_pid(self, c):
        h = self.headers.get('X-Profile')
        if h and h.isdigit() and c.execute('SELECT 1 FROM profiles WHERE id=?', (int(h),)).fetchone():
            return int(h)
        r = c.execute("SELECT value FROM app_meta WHERE key='active_profile'").fetchone()
        if r and r['value'].isdigit() and c.execute('SELECT 1 FROM profiles WHERE id=?', (int(r['value']),)).fetchone():
            return int(r['value'])
        return c.execute('SELECT id FROM profiles ORDER BY id LIMIT 1').fetchone()['id']

    def api(self, m, p, q):
        self._defer, self._out = True, None
        try:
            with db() as c:
                pid = self.current_pid(c)
                self.api_inner(c, pid, m, p, q)
        finally:
            self._defer = False
        if self._out:
            self.send_json(*self._out)

    def api_inner(self, c, pid, m, p, q):
        if p == '/api/state' and m == 'GET':
            prof = c.execute('SELECT * FROM profiles WHERE id=?', (pid,)).fetchone()
            plist = c.execute('SELECT p.*, (SELECT COUNT(*) FROM takes t WHERE t.profile_id=p.id) n, (SELECT COALESCE(SUM(bytes),0) FROM takes t WHERE t.profile_id=p.id) b FROM profiles p ORDER BY p.id').fetchall()
            return self.send_json({
                'active': pid, 'profile': profile_json(prof), 'profiles': [profile_json(r, True) for r in plist],
                'settings': {r['key']: json.loads(r['value']) for r in c.execute('SELECT key,value FROM settings WHERE profile_id=?', (pid,))},
                'progress': {r['lesson_id']: r['stars'] for r in c.execute('SELECT lesson_id,stars FROM progress WHERE profile_id=?', (pid,))},
                'xp_total': c.execute('SELECT COALESCE(SUM(amount),0) FROM xp_log WHERE profile_id=?', (pid,)).fetchone()[0],
                'xp_days': {r['day']: r['s'] for r in c.execute('SELECT day,SUM(amount) s FROM xp_log WHERE profile_id=? GROUP BY day', (pid,))},
                'awards': {r['id']: r['earned_at'] for r in c.execute('SELECT id,earned_at FROM awards WHERE profile_id=?', (pid,))},
                'themes': [{'id': r['id'], 'name': r['name'], 'vars': json.loads(r['vars'])} for r in c.execute('SELECT * FROM themes ORDER BY rowid')],
                'recordings_dir': REC})
        if p == '/api/settings' and m == 'PUT':
            for k, v in self.body_json().items():
                if k in SETTING_KEYS:
                    c.execute('INSERT INTO settings(profile_id,key,value) VALUES(?,?,?) ON CONFLICT(profile_id,key) DO UPDATE SET value=excluded.value', (pid, k, json.dumps(v)))
            return self.send_json({'ok': True})
        if p == '/api/progress' and m == 'POST':
            d = self.body_json(); lid = str(d.get('lesson_id', ''))[:60]; stars = int(d.get('stars', 0))
            if not SAFE_NAME.match(lid) or not 0 <= stars <= 3:
                raise ApiError(400, 'Bad progress')
            c.execute('INSERT INTO progress(profile_id,lesson_id,stars,updated_at) VALUES(?,?,?,?) ON CONFLICT(profile_id,lesson_id) DO UPDATE SET stars=MAX(stars,excluded.stars), updated_at=excluded.updated_at', (pid, lid, stars, now_iso()))
            return self.send_json({'ok': True})
        if p == '/api/xp' and m == 'POST':
            d = self.body_json(); day = str(d.get('day', ''))
            if not re.match(r'^\d{4}-\d{2}-\d{2}$', day):
                raise ApiError(400, 'Bad day')
            c.execute('INSERT INTO xp_log(profile_id,ts,day,amount,source) VALUES(?,?,?,?,?)', (pid, now_iso(), day, int(d.get('amount', 0)), str(d.get('source', ''))[:60]))
            return self.send_json({'ok': True})
        if p == '/api/awards' and m == 'POST':
            d = self.body_json()
            c.execute('INSERT OR IGNORE INTO awards(profile_id,id,name,description,earned_at) VALUES(?,?,?,?,?)', (pid, str(d['id'])[:60], str(d.get('name', ''))[:80], str(d.get('description', ''))[:200], str(d.get('earned_at') or now_iso())))
            return self.send_json({'ok': True})
        if p == '/api/reset' and m == 'POST':
            if self.body_json().get('what') != 'progress':
                raise ApiError(400, 'Unknown reset')
            for t in ('progress', 'xp_log', 'awards'):
                c.execute(f'DELETE FROM {t} WHERE profile_id=?', (pid,))
            return self.send_json({'ok': True})

        # ---- singer lookup (asks Wikipedia; only the name typed by the user is sent)
        if p == '/api/lookup' and m == 'GET':
            if self.headers.get('X-Voicelab') != '1':
                raise ApiError(403, 'Missing header')
            title = (q.get('title') or [''])[0].strip()[:120]
            term = (q.get('q') or [''])[0].strip()[:80]
            if title:
                d = wiki_get({'action': 'query', 'prop': 'extracts|info', 'inprop': 'url', 'explaintext': '1', 'redirects': '1', 'titles': title})
                pages = (d.get('query') or {}).get('pages') or []
                if not pages or pages[0].get('missing'):
                    raise ApiError(404, 'No such article')
                pg = pages[0]; res = parse_vocal(pg.get('extract') or '')
                res.update({'title': pg.get('title'), 'url': pg.get('fullurl')})
                return self.send_json(res)
            if len(term) < 2:
                raise ApiError(400, 'Type a name to look up')
            d = wiki_get({'action': 'query', 'generator': 'search', 'gsrsearch': term + ' singer', 'gsrlimit': '6', 'prop': 'pageprops|extracts', 'ppprop': 'wikibase-shortdesc', 'exintro': '1', 'explaintext': '1', 'exlimit': 'max', 'exchars': '200'})
            pages = sorted((d.get('query') or {}).get('pages') or [], key=lambda x: x.get('index', 99))
            return self.send_json([{'title': x.get('title'), 'desc': ((x.get('pageprops') or {}).get('wikibase-shortdesc') or '')[:140]} for x in pages])

        # ---- body entries (measurements, sizes, hair sessions, milestones, looks, goals)
        if p == '/api/entries' and m == 'GET':
            t = (q.get('type') or [''])[0]
            rows = c.execute('SELECT * FROM entries WHERE profile_id=?' + (' AND type=?' if t else '') + ' ORDER BY day, id', (pid, t) if t else (pid,)).fetchall()
            return self.send_json([{'id': r['id'], 'type': r['type'], 'day': r['day'], 'data': json.loads(r['data'])} for r in rows])
        if p == '/api/entries' and m == 'POST':
            d = self.body_json(); t = d.get('type'); day = str(d.get('day', ''))
            if t not in ENTRY_TYPES or not re.match(r'^\d{4}-\d{2}-\d{2}$', day):
                raise ApiError(400, 'Bad entry')
            data = json.dumps(d.get('data') or {})
            if len(data) > 20000:
                raise ApiError(413, 'Entry too large')
            cur = c.execute('INSERT INTO entries(profile_id,type,day,data,created_at) VALUES(?,?,?,?,?)', (pid, t, day, data, now_iso()))
            return self.send_json({'id': cur.lastrowid})
        mm = re.match(r'^/api/entries/(\d+)$', p)
        if mm and m in ('PUT', 'DELETE'):
            if not c.execute('SELECT 1 FROM entries WHERE id=? AND profile_id=?', (int(mm.group(1)), pid)).fetchone():
                raise ApiError(404, 'No such entry')
            if m == 'DELETE':
                r0 = c.execute('SELECT type,data FROM entries WHERE id=?', (int(mm.group(1)),)).fetchone()
                if r0['type'] == 'singer':
                    ph = (json.loads(r0['data']) or {}).get('photo')
                    if ph: remove_file(PHOTOS, str(ph))
                c.execute('DELETE FROM entries WHERE id=?', (int(mm.group(1)),))
            else:
                d = self.body_json(); day = str(d.get('day', ''))
                if not re.match(r'^\d{4}-\d{2}-\d{2}$', day):
                    raise ApiError(400, 'Bad day')
                r0 = c.execute('SELECT type,data FROM entries WHERE id=?', (int(mm.group(1)),)).fetchone()
                nd = d.get('data') or {}
                if r0['type'] == 'singer':
                    oph = (json.loads(r0['data']) or {}).get('photo')
                    if oph and oph != nd.get('photo'): remove_file(PHOTOS, str(oph))
                c.execute('UPDATE entries SET day=?, data=? WHERE id=?', (day, json.dumps(nd)[:20000], int(mm.group(1))))
            return self.send_json({'ok': True})

        # ---- recordings
        if p == '/api/audio' and m == 'POST':
            ext = (q.get('ext') or ['wav'])[0]
            if ext not in ('wav', 'webm', 'ogg', 'm4a'):
                raise ApiError(400, 'Bad extension')
            ts = int((q.get('ts') or [str(int(time.time() * 1000))])[0])
            n = int(self.headers.get('Content-Length') or 0)
            if n <= 0 or n > 600_000_000:
                raise ApiError(413, 'Bad size')
            folder = c.execute('SELECT folder FROM profiles WHERE id=?', (pid,)).fetchone()['folder']
            os.makedirs(os.path.join(REC, folder), exist_ok=True)
            base = datetime.fromtimestamp(ts / 1000).strftime('%Y-%m-%d_%H-%M-%S') + ('_sing' if (q.get('kind') or [''])[0] == 'sing' else '')
            name, i = f'{base}.{ext}', 2
            while os.path.exists(os.path.join(REC, folder, name)):
                name = f'{base}_{i}.{ext}'; i += 1
            left = n
            with open(os.path.join(REC, folder, name), 'wb') as f:
                while left > 0:
                    chunk = self.rfile.read(min(65536, left))
                    if not chunk:
                        break
                    f.write(chunk); left -= len(chunk)
            return self.send_json({'file': f'{folder}/{name}' if folder else name})
        if p == '/api/takes' and m == 'GET':
            return self.send_json([take_row(r) for r in c.execute('SELECT * FROM takes WHERE profile_id=? ORDER BY ts DESC', (pid,))])
        if p == '/api/takes' and m == 'POST':
            d = self.body_json(); f = str(d.get('file', '')); fp = safe_rel(f)
            if not fp or not os.path.isfile(fp):
                raise ApiError(400, 'Unknown file')
            z = d.get('zone') or [0, 0]
            kind = 'sing' if d.get('kind') == 'sing' else 'talk'
            cur = c.execute('INSERT INTO takes(profile_id,ts,file,dur,stats,pts,zone_lo,zone_hi,res_target,bytes,kind,song) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
                            (pid, int(d['ts']), f, float(d.get('dur', 0)), json.dumps(d.get('stats') or {}), json.dumps(d.get('pts') or []), float(z[0]), float(z[1]), float(d.get('res_target', 0)), os.path.getsize(fp), kind, str(d.get('song') or '')[:120] or None))
            return self.send_json({'id': cur.lastrowid})
        if p == '/api/takes/cleanup' and m == 'POST':
            d = self.body_json(); count = 0; freed = 0
            kind = 'sing' if d.get('kind') == 'sing' else 'talk'
            if d.get('all'):
                rows = c.execute('SELECT id,file FROM takes WHERE profile_id=? AND kind=?', (pid, kind)).fetchall()
            else:
                cutoff = int((time.time() - int(d.get('older_than_days', 30)) * 86400) * 1000)
                rows = c.execute('SELECT id,file FROM takes WHERE profile_id=? AND kind=? AND ts<?', (pid, kind, cutoff)).fetchall()
            for r in rows:
                fp = safe_rel(r['file'])
                if fp and os.path.isfile(fp):
                    freed += os.path.getsize(fp)
                remove_take(c, r); count += 1
            return self.send_json({'deleted': count, 'freed': freed})
        mm = re.match(r'^/api/takes/(\d+)$', p)
        if mm and m == 'DELETE':
            row = c.execute('SELECT id,file FROM takes WHERE id=? AND profile_id=?', (int(mm.group(1)), pid)).fetchone()
            if not row:
                raise ApiError(404, 'No such take')
            remove_take(c, row)
            return self.send_json({'ok': True})

        # ---- backing tracks (the user's own audio files, kept locally) and singer photos
        if p == '/api/tracks' and m == 'GET':
            return self.send_json([{'id': r['id'], 'name': r['name'], 'file': r['file'], 'bytes': r['bytes']} for r in c.execute('SELECT * FROM tracks WHERE profile_id=? ORDER BY id DESC', (pid,))])
        if p == '/api/tracks' and m == 'POST':
            ext = (q.get('ext') or [''])[0].lower()
            name = re.sub(r'[\x00-\x1f<>]', '', (q.get('name') or ['Song'])[0]).strip()[:100] or 'Song'
            n = int(self.headers.get('Content-Length') or 0)
            if ext not in TRACK_EXT or n <= 0 or n > 200_000_000:
                raise ApiError(400, 'Unsupported file or size')
            fn = f"{int(time.time() * 1000)}_{slugify(name)}.{ext}"
            left = n
            with open(os.path.join(TRACKS, fn), 'wb') as f:
                while left > 0:
                    chunk = self.rfile.read(min(65536, left))
                    if not chunk:
                        break
                    f.write(chunk); left -= len(chunk)
            cur = c.execute('INSERT INTO tracks(profile_id,name,file,bytes,created_at) VALUES(?,?,?,?,?)', (pid, name, fn, n, now_iso()))
            return self.send_json({'id': cur.lastrowid, 'file': fn})
        mm = re.match(r'^/api/tracks/(\d+)$', p)
        if mm and m == 'DELETE':
            row = c.execute('SELECT * FROM tracks WHERE id=? AND profile_id=?', (int(mm.group(1)), pid)).fetchone()
            if not row:
                raise ApiError(404, 'No such track')
            remove_file(TRACKS, row['file']); c.execute('DELETE FROM tracks WHERE id=?', (row['id'],))
            return self.send_json({'ok': True})
        if p == '/api/photos' and m == 'POST':
            ext = (q.get('ext') or [''])[0].lower()
            n = int(self.headers.get('Content-Length') or 0)
            if ext not in PHOTO_EXT or n <= 0 or n > 8_000_000:
                raise ApiError(400, 'Unsupported image or size')
            fn = f"p{pid}_{int(time.time() * 1000)}.{ext}"
            with open(os.path.join(PHOTOS, fn), 'wb') as f:
                f.write(self.rfile.read(n))
            return self.send_json({'file': fn})

        # ---- profiles
        if p == '/api/profiles' and m == 'POST':
            d = self.body_json(); name = str(d.get('name', '')).strip()[:40]
            if not name:
                raise ApiError(400, 'Name is required')
            aim = d.get('aim') if d.get('aim') in AIMS else 'feminine'
            color = d.get('color') if re.match(r'^#[0-9a-fA-F]{6}$', str(d.get('color', ''))) else '#5bcefa'
            used = {r['folder'] for r in c.execute('SELECT folder FROM profiles')}
            folder, i = slugify(name), 2
            while folder in used:
                folder = f'{slugify(name)}-{i}'; i += 1
            cur = c.execute('INSERT INTO profiles(name,pronouns,aim,notes,color,folder,created_at) VALUES(?,?,?,?,?,?,?)',
                            (name, str(d.get('pronouns', ''))[:40], aim, str(d.get('notes', ''))[:2000], color, folder, now_iso()))
            lo, hi = AIMS[aim]
            for k, v in (('low', lo), ('high', hi)):
                c.execute('INSERT INTO settings(profile_id,key,value) VALUES(?,?,?)', (cur.lastrowid, k, json.dumps(v)))
            return self.send_json({'id': cur.lastrowid})
        mm = re.match(r'^/api/profiles/(\d+)(/activate)?$', p)
        if mm:
            tid = int(mm.group(1))
            if not c.execute('SELECT 1 FROM profiles WHERE id=?', (tid,)).fetchone():
                raise ApiError(404, 'No such profile')
            if mm.group(2) and m == 'POST':
                c.execute("INSERT INTO app_meta(key,value) VALUES('active_profile',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (str(tid),))
                return self.send_json({'ok': True})
            if m == 'PUT':
                d = self.body_json(); sets, vals = [], []
                if 'name' in d:
                    nm = str(d['name']).strip()[:40]
                    if not nm:
                        raise ApiError(400, 'Name is required')
                    sets.append('name=?'); vals.append(nm)
                if 'pronouns' in d: sets.append('pronouns=?'); vals.append(str(d['pronouns'])[:40])
                if 'notes' in d: sets.append('notes=?'); vals.append(str(d['notes'])[:2000])
                if d.get('aim') in AIMS: sets.append('aim=?'); vals.append(d['aim'])
                if re.match(r'^#[0-9a-fA-F]{6}$', str(d.get('color', ''))): sets.append('color=?'); vals.append(d['color'])
                if 'baseline' in d:
                    sets.append('baseline=?'); vals.append(json.dumps(d['baseline']) if d['baseline'] else None)
                if sets:
                    c.execute(f"UPDATE profiles SET {','.join(sets)} WHERE id=?", (*vals, tid))
                return self.send_json({'ok': True})
            if m == 'DELETE':
                if c.execute('SELECT COUNT(*) FROM profiles').fetchone()[0] <= 1:
                    raise ApiError(400, 'Keep at least one profile')
                folder = c.execute('SELECT folder FROM profiles WHERE id=?', (tid,)).fetchone()['folder']
                for r in c.execute('SELECT id,file FROM takes WHERE profile_id=?', (tid,)).fetchall():
                    remove_take(c, r)
                for r in c.execute("SELECT data FROM entries WHERE profile_id=? AND type='singer'", (tid,)).fetchall():
                    ph = (json.loads(r['data']) or {}).get('photo')
                    if ph: remove_file(PHOTOS, str(ph))
                for r in c.execute('SELECT file FROM tracks WHERE profile_id=?', (tid,)).fetchall():
                    remove_file(TRACKS, r['file'])
                for t in ('settings', 'progress', 'xp_log', 'awards', 'entries', 'tracks'):
                    c.execute(f'DELETE FROM {t} WHERE profile_id=?', (tid,))
                c.execute('DELETE FROM profiles WHERE id=?', (tid,))
                if folder:
                    try: os.rmdir(os.path.join(REC, folder))
                    except OSError: pass
                nxt = c.execute('SELECT id FROM profiles ORDER BY id LIMIT 1').fetchone()['id']
                act = c.execute("SELECT value FROM app_meta WHERE key='active_profile'").fetchone()
                if not act or act['value'] == str(tid):
                    c.execute("INSERT INTO app_meta(key,value) VALUES('active_profile',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (str(nxt),))
                return self.send_json({'active': nxt})
        raise ApiError(404, 'Unknown endpoint')


def already_running():
    try:
        with urllib.request.urlopen(f'http://127.0.0.1:{PORT}/api/state', timeout=2) as r:
            return b'recordings_dir' in r.read()
    except Exception:
        return False


def main():
    import threading, webbrowser
    open_browser = FROZEN or '--open' in sys.argv
    url = f'http://localhost:{PORT}'
    if open_browser and already_running():
        webbrowser.open(url)
        return
    init()
    try:
        srv = ThreadingHTTPServer((HOST, PORT), H)
    except OSError as e:
        print(f'Cannot listen on {HOST}:{PORT}: {e}', file=sys.stderr)
        sys.exit(1)
    if sys.stdout is not None:
        print(f'Voicelab running at {url}  (your data: {HOME})', flush=True)
        if FROZEN:
            print('Leave this window open while you use Voicelab. Close it to stop.', flush=True)
    if open_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
