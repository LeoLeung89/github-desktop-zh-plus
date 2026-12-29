"""Local macOS updater. Download only stable official builds and JSON translations."""
import ctypes,fcntl,hashlib,json,os,plistlib,re,shutil,subprocess,sys,tempfile,time,zipfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
LIVE=HERE.parents[3]
ROOT=LIVE.parent/'.yuantan-updates'
NEXT=ROOT/'ready.app'
BACK=ROOT/'previous.backup'
STATE=ROOT/'state.json'
EX=Path('Contents/Resources/app/explore')
NODE=LIVE/'Contents/MacOS/GitHub Desktop'
BASE='https://central.github.com/deployments/desktop/desktop/'
DICT='https://raw.githubusercontent.com/lldwb/github-desktop-zh-cn/HEAD/dictionaries/{}/zh-CN.json'
REQ='identifier "com.github.GitHubClient" and anchor apple generic and certificate leaf[subject.OU] = "VEKTX9H2N7" and certificate leaf[field.1.2.840.113635.100.6.1.13] exists'
def must(b,msg):
 if not b:raise RuntimeError(msg)
def run(*cmd,timeout=120,env=None):
 if cmd[0]==NODE:env=dict(os.environ,ELECTRON_RUN_AS_NODE='1')
 r=subprocess.run(list(map(str,cmd)),capture_output=True,text=True,timeout=timeout,env=env)
 must(not r.returncode,Path(cmd[0]).name+' 失败 '+(r.stderr or r.stdout)[-450:])
 return r.stdout
def read(p):return json.loads(p.read_text())
def state():return read(STATE) if STATE.is_file() else {}
def write(**kw):
 s={**state(),**kw,'time':int(time.time()*1000)}
 f=ROOT/'state.tmp';f.write_text(json.dumps(s,ensure_ascii=False));os.replace(f,STATE)
def ver(v):
 must(re.fullmatch(r'[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}',v),'版本格式不受支持')
 return tuple(map(int,v.split('.')))
def version(a):return plistlib.loads((a/'Contents/Info.plist').read_bytes())['CFBundleShortVersionString']
def digest(a):
 r=subprocess.run(['/usr/bin/codesign','-dv','--verbose=4',str(a)],capture_output=True,text=True)
 m=re.search(r'^CDHash=([0-9a-f]+)$',r.stderr,re.M);must(m,'无法读取签名');return m[1]
def verify(a,official=False):
 must(a.is_dir() and not a.is_symlink(),'安装目录异常')
 run('/usr/bin/codesign','--verify','--deep','--strict',a)
 if official:
  run('/usr/bin/codesign','--verify','-R='+REQ,a)
  run('/usr/sbin/spctl','--assess','--type','execute',a)
  must('arm64' in run('/usr/bin/lipo','-archs',a/'Contents/MacOS/GitHub Desktop'),'芯片架构不匹配')
def proxy():
 p=run('/usr/sbin/scutil','--proxy')
 port=re.search(r'HTTPSPort : (\d+)',p)
 if 'HTTPSEnable : 1' in p and re.search(r'HTTPSProxy : (127\.0\.0\.1|localhost)\s',p) and port:return ['--proxy','http://127.0.0.1:'+port[1]]
 return []
def fetch(url,f,limit,sec=35):
 opts=['/usr/bin/curl','-q','-fsSL','--proto','=https','--proto-redir','=https','--connect-timeout','12','--max-time',str(sec),'--max-filesize',str(limit),'--retry','1','--retry-delay','2','-o',f]
 try:run(*opts,url,timeout=sec*2+12)
 except Exception:
  p=proxy()
  if not p:raise
  run(*opts,*p,url,timeout=sec*2+12)
 must(0<f.stat().st_size<=limit,'下载大小异常')
def dictionary(f,v):
 d=read(f)
 must(d['_meta']['version']==v and d['_meta']['formatVersion']==2,'中文词典版本不匹配')
 for k in ['common','macos']:
  must(isinstance(d[k],dict) and all(isinstance(x,str) for x in d[k].values()),'词典内容格式异常')
def smoke(a):
 for mode,mark in [('work','WORK_OK'),('repo','REPO_OK')]: 
  env={**os.environ,'LEO_ZH_CHECK':mode}
  env.pop('LEO_DESKTOP_WORK',None)
  with tempfile.TemporaryDirectory(prefix='leo-verify-') as t:
   demo=Path(t)/'Desktop-Demo'
   args=[]
   if mode=='repo':
    env.update(GIT_CONFIG_GLOBAL=str(Path(t)/'test.gitconfig'),GIT_CONFIG_NOSYSTEM='1')
    run('/usr/bin/git','init','-q','-b','main',demo,env=env)
    run('/usr/bin/git','-C',demo,'-c','user.name=Test','-c','user.email=test@example.invalid','commit','-q','--allow-empty','-m','test',env=env)
    args=['--cli-open',demo]
   msg=run(a/'Contents/MacOS/GitHub Desktop',*args,timeout=60,env=env)
   if mode=='repo':must('EXPLORE_OK' in msg and 'ASSISTANTS_OK' in msg and 'SEARCH_UI_OK' in msg and 'GAMES_OK' in msg,'增强页面切换失败')
  must(mark in msg,'启动自检未通过 '+mode)
def build(archive,lang,source,icon,v,tmp):
 dictionary(lang,v)
 with zipfile.ZipFile(archive) as z:
  must(sum(x.file_size for x in z.infolist())<4000000000,'安装包过大')
  must(all(not n.startswith('/') and '..' not in Path(n).parts for n in z.namelist()),'压缩包路径异常')
 run('/usr/bin/ditto','-x','-k',archive,tmp,timeout=220)
 a=tmp/'GitHub Desktop.app'
 verify(a,True)
 must(version(a)==v,'官方下载地址与版本清单不同步，稍后重试')
 dst=a/EX;r=a/'Contents/Resources';p=a/'Contents/Info.plist'
 for f in [p,r/'app',r/'app/package.json',r/'app/main.js',r/'app/renderer.js']:
  must(f.resolve()==f and f.exists(),'官方应用目录结构发生变化')
 meta=plistlib.loads(p.read_bytes());meta.update(CFBundleDisplayName='探源Hub',CFBundleName='GitHub Desktop',CFBundleIdentifier='io.github.leoleung89.yuantan',CFBundleIconFile='Explore.icns')
 must('x-github-desktop-auth' in str(meta['CFBundleURLTypes']),'登录协议发生变化')
 for k in ['CFBundleIconName']:meta.pop(k,None)
 p.write_bytes(plistlib.dumps(meta));shutil.copyfile(icon,r/'Explore.icns')
 run('/usr/bin/sips','-s','format','png','-z','256','256',r/'Explore.icns','--out',r/'app/static/logo-64x64@2x.png')
 pkg=r/'app/package.json';data=read(pkg)
 must(data['version']==v and data['main']=='./main.js','上游入口变化')
 data.update(main='./explore/start.cjs',productName='探源Hub');pkg.write_text(json.dumps(data,ensure_ascii=False))
 shutil.copytree(source,dst,ignore=shutil.ignore_patterns('__pycache__','*.pyc','dict.json','translate.cjs'))
 shutil.copyfile(lang,dst/'dict.json')
 (dst/'UPDATE-NOTICE.txt').write_text(f'GitHub Desktop {v} MIT https://github.com/desktop/desktop\nUnofficial local modification. GPL-3.0 translation data: '+DICT.format(v)+'\nSHA256 '+hashlib.sha256(lang.read_bytes()).hexdigest()+'\nSee dict-LICENSE and apply.cjs\nLocal inference via MLX Qwen2.5-1.5B-Instruct-4bit.\n')
 html=r/'app/index.html';text=html.read_text()
 must('<script defer src=renderer.js>' in text,'工作台入口已变化')
 html.write_text(text.replace('<title>GitHub Desktop</title>','<title>探源Hub</title>').replace('<script defer src=renderer.js>','<script defer src=explore/tabs.js></script><script defer src=renderer.js>').replace('</head>','<link href=explore/tabs.css rel=stylesheet></head>'))
 counts=run(NODE,'--expose-internals',dst/'apply.cjs',r/'app')
 for f in dst.iterdir():
  if f.suffix in ('.js','.cjs'):run(NODE,'--check',f)
 for f in ['start.cjs','core.cjs','preload.cjs','ui.js','index.html','ui.css','ai.py','update.py','apply.cjs','dict-LICENSE','maintenance.cjs','system-ui.js','selftest.cjs','tabs.js','tabs.css','glass.css','leo-feibai.png','gallery.js','icons.js','catalog.json','games.json','games.cjs','media.cjs','research.cjs','finder.cjs','browse.js','assistants.cjs','copilot-session.cjs','assistant-ui.js','hub.js','match.js','discover.cjs']:
  must((dst/f).read_bytes()==(source/f).read_bytes(),'增强功能复制校验失败')
 run('/usr/bin/codesign','--force','--sign','-',a)
 verify(a);smoke(a);return a,counts
def prepare():
 current=version(LIVE);s=state()
 if s.get('pending') and NEXT.exists():return
 write(msg='正在检查官方稳定版',checked=int(time.time()*1000),pending=None)
 with tempfile.TemporaryDirectory(dir=ROOT,prefix='build-') as tmp:
  t=Path(tmp);fetch(BASE+'changelog.json',t/'versions',8000000)
  v=max((x['version'] for x in read(t/'versions') if re.fullmatch(r'\d+\.\d+\.\d+',x['version'])),key=ver)
  write(latest=v)
  if ver(v)<=ver(current):write(msg='已是官方最新稳定版');return
  must(shutil.disk_usage(ROOT).free>4500000000,'安装盘可用空间不足')
  write(msg='等待或下载 '+v+' 对应的中文词典')
  try:fetch(DICT.format(v),t/'zh',4000000);dictionary(t/'zh',v)
  except Exception:write(msg='暂未取得匹配的中文词典，保留现版，下次自动重试');return
  write(msg='正在下载官方 Apple 芯片安装包 '+v)
  fetch(BASE+'latest/darwin-arm64',t/'official.zip',1600000000,900)
  write(msg='正在核验 GitHub 签名、自动汉化并测试仓库和增强页签')
  a,counts=build(t/'official.zip',t/'zh',HERE,LIVE/'Contents/Resources/Explore.icns',v,t)
  if NEXT.exists():shutil.rmtree(NEXT)
  a.rename(NEXT)
  write(msg='新版已验证，完全退出探源Hub后自动安装',pending=v,old=digest(LIVE),new=digest(NEXT),counts=counts)
def swap(a,b):
 libc=ctypes.CDLL(None,use_errno=True)
 r=libc.renamex_np(os.fsencode(a),os.fsencode(b),2)
 if r:raise OSError(ctypes.get_errno(),'原子交换失败')
def busy():
 return str(LIVE)+'/Contents/MacOS/' in run('/bin/ps','-axo','comm=')
def activate(rollback=False):
 s=state();candidate=BACK if rollback else NEXT
 if not rollback and not s.get('pending'):return
 target=s['backupHash'] if rollback else s['new']
 verify(candidate)
 must(digest(candidate)==target,'待安装副本校验失败')
 if not rollback:must(digest(LIVE)==s['old'] and ver(version(candidate))>ver(version(LIVE)),'当前版本已改变')
 if busy():write(msg='工作台还在运行，稍后退出时重试');return
 old=digest(LIVE);swap(LIVE,candidate)
 try:verify(LIVE);must(digest(LIVE)==target,'切换校验失败')
 except Exception:swap(LIVE,candidate);raise
 if not rollback:
  if BACK.exists():shutil.rmtree(BACK)
  candidate.rename(BACK)
 write(pending=None,backup=version(BACK),backupHash=old,msg=('已回退至 ' if rollback else '已自动更新至 ')+version(LIVE))
def main():
 ROOT.mkdir(mode=0o700,exist_ok=True)
 with open(ROOT/'lock','a') as lock:
  try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
  except BlockingIOError:return
  try:
   if sys.argv[1]=='check':prepare()
   elif sys.argv[1] in ('install','rollback'):
    for _ in range(90):
     if not busy():break
     time.sleep(1)
    activate(sys.argv[1]=='rollback')
  except Exception as e:
   write(msg='更新暂停，保留原版。'+str(e)[:230]);raise
if __name__=='__main__':main()
