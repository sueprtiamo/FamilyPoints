import json, sqlite3, time, secrets, hashlib, os
from datetime import datetime, timedelta, timezone
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from http.cookies import SimpleCookie
DB = os.environ.get('FP_DB', '/var/lib/familypoints/state.sqlite3')
PUBLIC = os.environ.get('FP_PUBLIC', '0') == '1'
def connect():
    db = sqlite3.connect(DB, timeout=10)
    db.execute('PRAGMA busy_timeout=10000')
    return db
with connect() as db:
    db.execute('PRAGMA journal_mode=WAL')
    db.execute('PRAGMA synchronous=NORMAL')
    db.executescript('CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY, version INTEGER, body TEXT); CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, expires REAL); CREATE TABLE IF NOT EXISTS attempts(ip TEXT PRIMARY KEY, start REAL, count INTEGER); CREATE TABLE IF NOT EXISTS history(version INTEGER PRIMARY KEY, body TEXT, saved REAL);')
class Handler(BaseHTTPRequestHandler):
    def reply(self, code, data, cookie=None):
        body=json.dumps(data, ensure_ascii=False).encode()
        self.send_response(code); self.send_header('Content-Type','application/json; charset=utf-8'); self.send_header('Cache-Control','no-store'); self.send_header('Content-Length',str(len(body)))
        if cookie: self.send_header('Set-Cookie',cookie)
        self.end_headers(); self.wfile.write(body)
    def authenticated(self):
        try:
            c=SimpleCookie(self.headers.get('Cookie','')); token=c['fp_session'].value
            with connect() as db: return db.execute('SELECT 1 FROM sessions WHERE token=? AND expires>?',(hashlib.sha256(token.encode()).hexdigest(),time.time())).fetchone() is not None
        except Exception: return False
    def do_GET(self):
        if self.path!='/api/state': return self.reply(404,{})
        if not PUBLIC and not self.authenticated(): return self.reply(401,{'error':'login'})
        with connect() as db: row=db.execute('SELECT version,body FROM state WHERE id=1').fetchone()
        self.reply(200,{'version':row[0] if row else 0,'state':json.loads(row[1]) if row else None})
    def do_POST(self):
        if self.headers.get('Origin')!='https://gao.aibosc.com': return self.reply(403,{'error':'origin'})
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=2000000: return self.reply(413,{'error':'size'})
            data=json.loads(self.rfile.read(size))
            if not isinstance(data,dict): raise ValueError()
        except Exception: return self.reply(400,{'error':'json'})
        if self.path=='/api/auth':
            ip=self.headers.get('X-Real-IP',self.client_address[0]); now=time.time()
            with connect() as db:
                db.execute('BEGIN IMMEDIATE')
                row=db.execute('SELECT start,count FROM attempts WHERE ip=?',(ip,)).fetchone()
                start,count=row if row and now-row[0]<300 else (now,0)
                if count>=10: return self.reply(429,{'error':'请五分钟后再试'})
                db.execute('INSERT OR REPLACE INTO attempts VALUES(?,?,?)',(ip,start,count+1))
            nowdt=datetime.now(timezone(timedelta(hours=8)))
            valid={ (nowdt+timedelta(minutes=m)).strftime('%H%M')[::-1] for m in (-1,0,1) }
            if str(data.get('password','')) not in valid: return self.reply(403,{'error':'密码不对，请再试一次'})
            token=secrets.token_urlsafe(32)
            with connect() as db:
                db.execute('DELETE FROM attempts WHERE ip=?',(ip,)); db.execute('DELETE FROM sessions WHERE expires<?',(now,))
                db.execute('INSERT INTO sessions VALUES(?,?)',(hashlib.sha256(token.encode()).hexdigest(),now+2592000))
            return self.reply(200,{'ok':True},'fp_session='+token+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=2592000')
        if self.path!='/api/state': return self.reply(404,{})
        if not self.authenticated(): return self.reply(401,{'error':'login'})
        s=data.get('state')
        try:
            assert isinstance(s,dict) and isinstance(s['kids'],list) and len(s['kids'])==2
            assert isinstance(s['cost'],(int,float)) and 1<=s['cost']<=999
            assert isinstance(s['prizes'],list) and len(s['prizes'])<=100 and all(isinstance(p,str) and len(p)<=100 for p in s['prizes'])
            for k in s['kids']:
                assert isinstance(k['name'],str) and 0<len(k['name'])<=100
                assert isinstance(k['img'],str) and (not k['img'] or k['img'].startswith('data:image/'))
                assert isinstance(k['tasks'],list) and isinstance(k['e'],list)
                for t in k['tasks']: assert isinstance(t['id'],int) and isinstance(t['t'],str) and isinstance(t['p'],(int,float))
                for e in k['e']: assert isinstance(e['d'],str) and isinstance(e['tid'],int) and isinstance(e['t'],str) and isinstance(e['p'],(int,float)) and e['s'] in ('ok','wait','no')
        except Exception: return self.reply(400,{'error':'invalid state'})
        with connect() as db:
            db.execute('BEGIN IMMEDIATE'); row=db.execute('SELECT version,body FROM state WHERE id=1').fetchone(); version=row[0] if row else 0
            if data.get('version')!=version: return self.reply(409,{'error':'conflict'})
            if row:
                db.execute('INSERT OR REPLACE INTO history VALUES(?,?,?)',(version,row[1],time.time()))
                db.execute('DELETE FROM history WHERE version < ?',(version - 99,))
            db.execute('INSERT OR REPLACE INTO state VALUES(1,?,?)',(version+1,json.dumps(s,ensure_ascii=False)))
        self.reply(200,{'version':version+1})
if __name__=='__main__': ThreadingHTTPServer((os.environ.get('FP_BIND','172.18.0.1'),int(os.environ.get('FP_PORT','8766'))),Handler).serve_forever()
