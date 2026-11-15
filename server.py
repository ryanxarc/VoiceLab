#!/usr/bin/env python3
"""Voicelab local server: serves the app, keeps data in SQLite, saves recordings to ./recordings.
Standard library only. Listens on 127.0.0.1 so nothing is reachable from other computers."""
import json, os, re, sqlite3, sys, time, mimetypes
from contextlib import contextmanager
from datetime import datetime
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote

BASE = os.path.dirname(os.path.abspath(__file__))
REC = os.path.join(BASE, 'recordings')
DATA = os.path.join(BASE, 'data')
DBP = os.path.join(DATA, 'voicelab.db')
HOST = '127.0.0.1'
PORT = int(os.environ.get('VOICELAB_PORT', '8742'))
SETTING_KEYS = {'low', 'high', 'res', 'gate', 'boost', 'goal', 'sound', 'unlockAll', 'theme', 'secs'}
SAFE_NAME = re.compile(r'^[\w.\-]+$')
mimetypes.add_type('audio/wav', '.wav'); mimetypes.add_type('audio/webm', '.webm'); mimetypes.add_type('audio/ogg', '.ogg')

THEMES = [
    ('plum', 'Pride Night', {'bg': '#120f26', 'bg2': '#1a1636', 'card': '#221d46', 'card2': '#2b2557', 'line': '#3b3473', 'line2': '#4a4290', 'blue': '#5bcefa', 'blue-d': '#2f9fcc', 'glow': '#2a2263'}),
    ('ocean', 'Midnight Ocean', {'bg': '#0a1420', 'bg2': '#0f1d2e', 'card': '#14263b', 'card2': '#1a3250', 'line': '#25456b', 'line2': '#31588a', 'blue': '#4fd1c5', 'blue-d': '#2b9a90', 'glow': '#123a5a'}),
    ('forest', 'Forest', {'bg': '#0e1913', 'bg2': '#13241b', 'card': '#19301f', 'card2': '#214029', 'line': '#2f5a3c', 'line2': '#3d7550', 'blue': '#7be0a6', 'blue-d': '#4fb97f', 'glow': '#1c4a33'}),
    ('ember', 'Warm Ember', {'bg': '#1c1210', 'bg2': '#261815', 'card': '#33201b', 'card2': '#432a23', 'line': '#5e3b31', 'line2': '#7a4e41', 'blue': '#ffb454', 'blue-d': '#d98a2b', 'glow': '#5a2e1f'}),
]

SCHEMA = """
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS progress(lesson_id TEXT PRIMARY KEY, stars INTEGER NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS xp_log(id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, day TEXT NOT NULL, amount INTEGER NOT NULL, source TEXT);
CREATE TABLE IF NOT EXISTS awards(id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT, earned_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS themes(id TEXT PRIMARY KEY, name TEXT NOT NULL, vars TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS takes(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, file TEXT NOT NULL UNIQUE,
  dur REAL, stats TEXT, pts TEXT, zone_lo REAL, zone_hi REAL, res_target REAL, bytes INTEGER);
CREATE INDEX IF NOT EXISTS takes_ts ON takes(ts);
"""


@contextmanager
def db():
    c = sqlite3.connect(DBP, timeout=10)
    c.row_factory = sqlite3.Row
    try:
        yield c
        c.commit()
    finally:
        c.close()


def init():
    os.makedirs(REC, exist_ok=True); os.makedirs(DATA, exist_ok=True)
    with db() as c:
        c.execute('PRAGMA journal_mode=WAL')
        c.executescript(SCHEMA)
        for tid, name, vars_ in THEMES:
            c.execute('INSERT OR IGNORE INTO themes(id,name,vars) VALUES(?,?,?)', (tid, name, json.dumps(vars_)))
        c.execute('PRAGMA user_version=1')


class ApiError(Exception):
    def __init__(self, code, msg):
        self.code, self.msg = code, msg


def now_iso():
    return datetime.now().astimezone().isoformat(timespec='seconds')


def take_row(r):
    return {'id': r['id'], 'ts': r['ts'], 'file': r['file'], 'dur': r['dur'], 'stats': json.loads(r['stats'] or '{}'),
            'pts': json.loads(r['pts'] or '[]'), 'zone': [r['zone_lo'], r['zone_hi']], 'resT': r['res_target'], 'bytes': r['bytes']}


def remove_take(c, row):
    try:
        os.remove(os.path.join(REC, row['file']))
    except FileNotFoundError:
        pass
    c.execute('DELETE FROM takes WHERE id=?', (row['id'],))


class H(BaseHTTPRequestHandler):
    server_version = 'Voicelab'
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    # ---- helpers
    def send_json(self, obj, code=200):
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
                return self.serve_recording(p[len('/recordings/'):])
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
        elif p.startswith('/css/') or p.startswith('/js/'):
            rel = p.lstrip('/')
        elif p == '/favicon.ico':
            self.send_response(204); self.send_header('Content-Length', '0'); self.end_headers(); return
        else:
            return self.send_err(404, 'Not found')
        fp = os.path.realpath(os.path.join(BASE, rel))
        allowed = [os.path.join(BASE, 'index.html')] if rel == 'index.html' else None
        ok = (fp in allowed) if allowed else any(fp.startswith(os.path.join(BASE, d) + os.sep) for d in ('css', 'js'))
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

    def serve_recording(self, name):
        if not SAFE_NAME.match(name):
            return self.send_err(404, 'Not found')
        fp = os.path.join(REC, name)
        if not os.path.isfile(fp):
            return self.send_err(404, 'Not found')
        size = os.path.getsize(fp)
        start, end, code = 0, size - 1, 200
        m = re.match(r'bytes=(\d*)-(\d*)$', self.headers.get('Range') or '')
        if m and (m.group(1) or m.group(2)):
            s, e = m.groups()
            if s:
                start = int(s); end = int(e) if e else size - 1
            else:
                start = max(0, size - int(e))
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
    def api(self, m, p, q):
        if p == '/api/state' and m == 'GET':
            with db() as c:
                return self.send_json({
                    'settings': {r['key']: json.loads(r['value']) for r in c.execute('SELECT key,value FROM settings')},
                    'progress': {r['lesson_id']: r['stars'] for r in c.execute('SELECT lesson_id,stars FROM progress')},
                    'xp_total': c.execute('SELECT COALESCE(SUM(amount),0) FROM xp_log').fetchone()[0],
                    'xp_days': {r['day']: r['s'] for r in c.execute('SELECT day,SUM(amount) s FROM xp_log GROUP BY day')},
                    'awards': {r['id']: r['earned_at'] for r in c.execute('SELECT id,earned_at FROM awards')},
                    'themes': [{'id': r['id'], 'name': r['name'], 'vars': json.loads(r['vars'])} for r in c.execute('SELECT * FROM themes ORDER BY rowid')],
                    'recordings_dir': REC})
        if p == '/api/settings' and m == 'PUT':
            d = self.body_json()
            with db() as c:
                for k, v in d.items():
                    if k in SETTING_KEYS:
                        c.execute('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', (k, json.dumps(v)))
            return self.send_json({'ok': True})
        if p == '/api/progress' and m == 'POST':
            d = self.body_json(); lid = str(d.get('lesson_id', ''))[:60]; stars = int(d.get('stars', 0))
            if not SAFE_NAME.match(lid) or not 0 <= stars <= 3:
                raise ApiError(400, 'Bad progress')
            with db() as c:
                c.execute('INSERT INTO progress(lesson_id,stars,updated_at) VALUES(?,?,?) ON CONFLICT(lesson_id) DO UPDATE SET stars=MAX(stars,excluded.stars), updated_at=excluded.updated_at', (lid, stars, now_iso()))
            return self.send_json({'ok': True})
        if p == '/api/xp' and m == 'POST':
            d = self.body_json(); day = str(d.get('day', ''))
            if not re.match(r'^\d{4}-\d{2}-\d{2}$', day):
                raise ApiError(400, 'Bad day')
            with db() as c:
                c.execute('INSERT INTO xp_log(ts,day,amount,source) VALUES(?,?,?,?)', (now_iso(), day, int(d.get('amount', 0)), str(d.get('source', ''))[:60]))
            return self.send_json({'ok': True})
        if p == '/api/awards' and m == 'POST':
            d = self.body_json()
            with db() as c:
                c.execute('INSERT OR IGNORE INTO awards(id,name,description,earned_at) VALUES(?,?,?,?)', (str(d['id'])[:60], str(d.get('name', ''))[:80], str(d.get('description', ''))[:200], str(d.get('earned_at') or now_iso())))
            return self.send_json({'ok': True})
        if p == '/api/reset' and m == 'POST':
            if self.body_json().get('what') != 'progress':
                raise ApiError(400, 'Unknown reset')
            with db() as c:
                c.execute('DELETE FROM progress'); c.execute('DELETE FROM xp_log'); c.execute('DELETE FROM awards')
            return self.send_json({'ok': True})
        if p == '/api/audio' and m == 'POST':
            ext = (q.get('ext') or ['wav'])[0]
            if ext not in ('wav', 'webm', 'ogg', 'm4a'):
                raise ApiError(400, 'Bad extension')
            ts = int((q.get('ts') or [str(int(time.time() * 1000))])[0])
            n = int(self.headers.get('Content-Length') or 0)
            if n <= 0 or n > 600_000_000:
                raise ApiError(413, 'Bad size')
            base = datetime.fromtimestamp(ts / 1000).strftime('%Y-%m-%d_%H-%M-%S')
            name, i = f'{base}.{ext}', 2
            while os.path.exists(os.path.join(REC, name)):
                name = f'{base}_{i}.{ext}'; i += 1
            left = n
            with open(os.path.join(REC, name), 'wb') as f:
                while left > 0:
                    chunk = self.rfile.read(min(65536, left))
                    if not chunk:
                        break
                    f.write(chunk); left -= len(chunk)
            return self.send_json({'file': name})
        if p == '/api/takes' and m == 'GET':
            with db() as c:
                return self.send_json([take_row(r) for r in c.execute('SELECT * FROM takes ORDER BY ts DESC')])
        if p == '/api/takes' and m == 'POST':
            d = self.body_json(); f = str(d.get('file', ''))
            if not SAFE_NAME.match(f) or not os.path.isfile(os.path.join(REC, f)):
                raise ApiError(400, 'Unknown file')
            z = d.get('zone') or [0, 0]
            with db() as c:
                cur = c.execute('INSERT INTO takes(ts,file,dur,stats,pts,zone_lo,zone_hi,res_target,bytes) VALUES(?,?,?,?,?,?,?,?,?)',
                                (int(d['ts']), f, float(d.get('dur', 0)), json.dumps(d.get('stats') or {}), json.dumps(d.get('pts') or []), float(z[0]), float(z[1]), float(d.get('res_target', 0)), os.path.getsize(os.path.join(REC, f))))
            return self.send_json({'id': cur.lastrowid})
        if p == '/api/takes/cleanup' and m == 'POST':
            d = self.body_json(); count = 0; freed = 0
            with db() as c:
                if d.get('all'):
                    rows = c.execute('SELECT id,file FROM takes').fetchall()
                else:
                    cutoff = int((time.time() - int(d.get('older_than_days', 30)) * 86400) * 1000)
                    rows = c.execute('SELECT id,file FROM takes WHERE ts<?', (cutoff,)).fetchall()
                for r in rows:
                    try:
                        freed += os.path.getsize(os.path.join(REC, r['file']))
                    except OSError:
                        pass
                    remove_take(c, r); count += 1
            return self.send_json({'deleted': count, 'freed': freed})
        mm = re.match(r'^/api/takes/(\d+)$', p)
        if mm and m == 'DELETE':
            with db() as c:
                row = c.execute('SELECT id,file FROM takes WHERE id=?', (int(mm.group(1)),)).fetchone()
                if not row:
                    raise ApiError(404, 'No such take')
                remove_take(c, row)
            return self.send_json({'ok': True})
        raise ApiError(404, 'Unknown endpoint')


def main():
    init()
    try:
        srv = ThreadingHTTPServer((HOST, PORT), H)
    except OSError as e:
        print(f'Cannot listen on {HOST}:{PORT}: {e}', file=sys.stderr)
        sys.exit(1)
    print(f'Voicelab running at http://localhost:{PORT}  (recordings: {REC})', flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
