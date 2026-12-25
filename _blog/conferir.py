# Confere o blog antes de publicar. Rodar dentro de _blog, depois do build.py. So publique com "problemas: 0".
import re,os,glob,json
from PIL import Image
import build as b
S='..'; bad=[]
CATS=['Histórias','Guias','Nichos','IA e futuro']
vistos={}
for a in b.A:
    n=a['slug']; e=lambda m:bad.append(f'{n}: {m}')
    if a['cat'] not in CATS: e('categoria fora da lista')
    if a['img'] in vistos: e('foto repetida de '+vistos[a['img']])
    vistos[a['img']]=n
    f=f'{S}/blog/{a["img"]}.jpg'
    if not os.path.exists(f): e('foto nao existe'); continue
    if a['data']<='2026-12-25': continue
    im=Image.open(f)
    if im.size!=(1200,860): e(f'foto com {im.size}, precisa 1200x860')
    if os.path.getsize(f)>320_000: e('foto acima de 320 KB')
    txt=re.sub(r'<[^>]+>',' ',a['html']); w=len(txt.split())
    if not 700<=w<=1500: e(f'{w} palavras, precisa de 700 a 1500')
    if len(a['titulo'])>62: e(f'titulo com {len(a["titulo"])} letras, maximo 62')
    if not 110<=len(a['desc'])<=158: e(f'descricao com {len(a["desc"])} letras, precisa de 110 a 158')
    if not 25<=len(a['curta'].split())<=65: e('resumo precisa de 25 a 65 palavras')
    if not 3<=len(a['faq'])<=5 or any(not t for q,t in a['faq']): e('precisa de 3 a 5 perguntas frequentes com resposta')
    if len(a['fontes'])<3 or not all('](http' in x for x in a['fontes']): e('precisa de 3 fontes com link')
    if a['html'].count('href="http')<2: e('precisa de 2 links de fonte dentro do texto')
    if a['html'].count('href="/blog/')<2: e('precisa de 2 links para outros artigos')
    if len(a['toc'])<4: e('precisa de 4 subtitulos ou mais')
    if not a['credito'].strip() or not a['alt'].strip(): e('falta credito ou texto alternativo da foto')
    for x in ('—','copies','R$ 260 mil','[COLE','TODO','lorem'):
        if x in open(glob.glob(f'[0-9]*-{n}.md')[0],encoding='utf8').read(): e(f'contem "{x}"')
for p in glob.glob(S+'/blog/*.html'):
    h=open(p,encoding='utf8').read()
    for u in re.findall(r'(?:href|src)="(/blog[^"#]*)"',h):
        q=S+('/blog/index.html' if u=='/blog' else u if '.' in u else u+'.html')
        if not os.path.exists(q): bad.append(f'{p}: link quebrado {u}')
    for i in re.findall(r'href="#([^"]+)"',h):
        if f'id="{i}"' not in h: bad.append(f'{p}: ancora {i}')
    for j in re.findall(r'ld\+json">\n(.*?)\n</script>',h,re.S): json.loads(j)
    if not(h.count('zw9dc4lizg')==1 and h.count("'29353461717657229'")==1 and h.count("gtag('config'")==1): bad.append(p+': medicao')
print('\n'.join(bad)); print('problemas:',len(bad))
