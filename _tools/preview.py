"""Preview the blog without Jekyll. Needs: pip install python-liquid markdown pyyaml pillow playwright
Checks every blog page at 3 widths ([overflow, broken images] errors), saves screenshots and
'Blog preview.html' (all pages in one file) in /tmp/shots."""
import os,re,shutil,glob
src=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out='/tmp/site'
shutil.rmtree(out,ignore_errors=True); shutil.copytree(src,out,ignore=shutil.ignore_patterns('.git'))
pat=re.compile(r'{% if ([\w ]+?) %}((?:(?!{% if ).)*?){% endif %}',re.S)
for p in ['index.html','work/index.html','services/index.html','tools/index.html','privacy/index.html','work/karen-plains/index.html','work/yeza/index.html','work/laziz/index.html','work/smoove/index.html']:
    s=open(src+'/'+p).read(); s=re.sub(r'\A---.*?\n---\n','',s,flags=re.S); env={}
    def assign(m): env[m[1]]=os.path.exists(src+m[2]); return ''
    s=re.sub(r'{% assign (\w+) = site.static_files \| where: "path", "([^"]+)" \| first %}',assign,s)
    while pat.search(s): s=pat.sub(lambda m:m[2] if any(env.get(x) for x in m[1].split(' or ')) else '',s)
    assert '{%' not in s,p
    open(out+'/'+p,'w').write(s)

import re,yaml,glob,os,datetime,markdown,subprocess,time
from liquid import Environment
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';O='/tmp/site/'; env=Environment()
def fm(f):
    s=open(R+f).read(); m=re.match(r'---\n(.*?)---\n',s,re.S); return (yaml.safe_load(m[1]) or {}) if m else {}, s[m.end():] if m else s
def lay(name,page,c,site):
    d,b=fm(f'_layouts/{name}.html'); r=env.parse(b).render(dict(page=page,content=c,site=site))
    return lay(d['layout'],page,r,site) if d.get('layout') else r
posts=[]
for f in sorted(glob.glob(R+'_posts/*.md'),reverse=True):
    d,b=fm(f[len(R):]); n=os.path.basename(f)[:-3]; d.update(date=datetime.datetime.fromisoformat(n[:10]),url=f'/blog/{n[11:]}/',body=markdown.markdown(b)); posts.append(d)
site={'posts':posts,'data':{k:yaml.safe_load(open(R+f'_data/{k}.yml')) for k in ('topics','words')}}
def w(u,s): os.makedirs(O+u,exist_ok=True); open(O+u+'index.html','w').write(s)
for p in posts: w(p['url'][1:],lay('post',p,p['body'],site))
d,b=fm('blog/index.html'); d['url']='/blog/'; w('blog/',lay('site',d,env.parse(b).render(dict(site=site)),site))
_,b=fm('sitemap.xml'); x=env.parse(b).render(dict(site=site)); import xml.dom.minidom as M; M.parseString(x); print('sitemap urls',x.count('<loc>'))
os.makedirs('/tmp/shots',exist_ok=True)
s=subprocess.Popen(['python3','-m','http.server','8785'],cwd=O,stdout=-3,stderr=-3);time.sleep(1)
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for u in ['/blog/']+[p['url'] for p in posts]+['/']:
        for W in (1280,390,320):
            g=b.new_page(viewport={'width':W,'height':844}); e=[]; g.on('pageerror',lambda x:e.append(str(x))); g.goto('http://localhost:8785'+u)
            g.evaluate("document.querySelectorAll('img').forEach(i=>{i.loading='eager'})"); g.wait_for_timeout(500)
            r=g.evaluate("[document.documentElement.scrollWidth-innerWidth,[...document.images].filter(i=>!i.naturalWidth).length]"); print(u,W,r,e)
            k=u.strip('/').split('/')[-1] or 'home'; g.add_style_tag(content='.sticky{display:none!important}')
            if W!=320: g.screenshot(path=f'/tmp/shots/b_{k[:12]}_{W}.png',full_page=u!='/')
            g.close()
s.kill()

import re,base64,mimetypes,glob,os
O='/tmp/site'
def uri(p):
    p=p.split('?')[0]; return f"data:{mimetypes.guess_type(p)[0] or 'font/woff2'};base64,"+base64.b64encode(open(O+p,'rb').read()).decode()
css=open(O+'/assets/site.css').read()
css=re.sub(r"@font-face\{[^}]*(Instrument Serif|IBM Plex Mono|Hanken Grotesk')[^}]*\}",'',css)
css=re.sub(r"url\(['\"]?(/assets/[^)'\"]+)['\"]?\)",lambda m:f'url({uri(m[1])})',css)
pages=['/blog/']+[p[len(O):-10] for p in sorted(glob.glob(O+'/blog/*/index.html')) if '<main' in open(p).read()]
H=[open(O+p+'index.html').read() for p in pages]; b=H[0]
mains=''.join(f'<main class="pv" data-p="{p}"{"" if i==0 else " hidden"}>'+re.search(r'<main[^>]*>(.*?)</main>',h,re.S)[1]+'</main>' for i,(p,h) in enumerate(zip(pages,H)))
mains=re.sub(r'<script type="application/ld.*?</script>','',mains,flags=re.S)
mains=re.sub(r'src="(/assets/[^"]+)"',lambda m:f'src="{uri(m[1])}"',mains)
hub=open(O+'/assets/site.js').read(); hub=hub[hub.index('/* Knowledge hub'):]
js='''document.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;var h=a.getAttribute('href');if(h[0]!=='/')return;var t=document.querySelector('.pv[data-p="'+h+'"]');if(!t){a.href='https://maningisylvester.com'+h;a.target='_blank';return;}e.preventDefault();document.querySelectorAll('.pv').forEach(function(m){m.hidden=m!==t});document.documentElement.style.scrollBehavior='auto';scrollTo(0,0);document.getElementById('head').classList.remove('open');});document.getElementById('navBtn').onclick=function(){document.getElementById('head').classList.toggle('open')};'''
out='<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Blog preview</title><style>'+css+'</style></head>'+b[b.index('<body'):b.index('<main')]+mains+b[b.index('<footer'):b.index('</footer>')+9]+'<script>'+js+hub+'</script></body></html>'
open('/tmp/shots/Blog preview.html','w').write(out); print(len(out)//1024,'KB',len(pages),'pages')
