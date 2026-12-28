# Confere o blog antes de publicar. Rodar dentro de _blog, depois do build.py. So publique com "problemas: 0".
import re,os,glob,json
from PIL import Image
import build as b
S='..'; bad=[]
for l in ('pt','en'):
    vistos={}
    for a in b.SETS[l]:
        n=a['slug']; e=lambda m:bad.append(f'{l} {n}: {m}')
        if a['cat'] not in b.T[l]['cats']: e('categoria fora da lista')
        if a['img'] in vistos: e('foto repetida de '+vistos[a['img']])
        vistos[a['img']]=n
        # foto em tres versoes (python3 foto.py ORIGINAL nome): WebP 1200, WebP 2200 e JPG so para a previa do link
        ok=True
        for x,tam,lim in (('.webp',(1200,860),320_000),('-2200.webp',(2200,1577),650_000),('.jpg',(1200,860),320_000)):
            f=f'{S}/blog/{a["img"]}{x}'
            if not os.path.exists(f): e(f'falta a foto {a["img"]}{x}: rode foto.py'); ok=False; continue
            im=Image.open(f)
            if im.size!=tam or im.format!=('WEBP' if 'webp' in x else 'JPEG'): e(f'{a["img"]}{x}: {im.format} {im.size}, precisa {tam}')
            if os.path.getsize(f)>lim: e(f'{a["img"]}{x} acima de {lim//1000} KB')
        if not ok: continue
        # regras que valem para todos
        if len(a['titulo'])>60: e(f'titulo com {len(a["titulo"])} letras, maximo 60')
        if not 105<=len(a['desc'])<=155: e(f'descricao com {len(a["desc"])} letras, precisa de 105 a 155')
        if not 3<=len(a['faq'])<=5 or any(not t for q,t in a['faq']): e('precisa de 3 a 5 perguntas frequentes com resposta')
        if l=='pt' and 'par' not in a and a['cat']!='Nichos' and 'so_pt' not in a: e('falta a versao em ingles em en/ (ou a linha "so_pt: motivo" no cabecalho)')
        if 'par' in a and (a['img'],a['data'])!=(a['par']['img'],a['par']['data']): e('foto ou data diferente da outra lingua')
        src=open(glob.glob(('en/' if l=='en' else '')+f'[0-9]*-{n}.md')[0],encoding='utf8').read()
        for x in ('—','copies de','R$ 260 mil','[COLE','TODO','lorem'):
            if x in src: e(f'contem "{x}"')
        # links para as ferramentas: no maximo 2, no idioma certo e em pagina que existe
        fer=re.findall(r'href="(/[^"]*)"',a['html']); fer=[u for u in fer if not u.startswith(b.T[l]['blog']+'/')]
        if len(fer)>2 or len(set(fer))!=len(fer): e('no maximo 2 links para ferramentas, sem repetir')
        for u in fer:
            if not re.match(r'/ferramentas(/|$)' if l=='pt' else r'/en/tools(/|$)',u): e(f'link interno fora do padrao: {u}')
        if a['data']<='2026-12-25': continue
        # regras dos artigos novos
        c=len(re.sub(r'<[^>]+>',' ',a['html']).split())
        if not 650<=c<=1500: e(f'{c} palavras, precisa de 650 a 1500')
        if not 25<=len(a['curta'].split())<=65: e('resumo precisa de 25 a 65 palavras')
        if len(a['fontes'])<3 or not all('](http' in x for x in a['fontes']): e('precisa de 3 fontes com link')
        if a['html'].count('href="http')<2: e('precisa de 2 links de fonte dentro do texto')
        if a['html'].count(f'href="{b.T[l]["blog"]}/')<2: e('precisa de 2 links para outros artigos')
        if len(a['toc'])<4: e('precisa de 4 subtitulos ou mais')
        if not a['credito'].strip() or not a['alt'].strip(): e('falta credito ou texto alternativo da foto')
# o ultimo artigo postado precisa estar em destaque no blog e em primeiro na pagina inicial
for l,blog,ini in (('pt','/blog/index.html','/index.html'),('en','/en/blog/index.html','/en/index.html')):
    u=b.url(max(b.SETS[l],key=lambda a:(a['data'],a['num'])))
    for p,c in ((blog,'lead'),(ini,'post')):
        m=re.search(rf'<a class="{c}"[^>]*href="([^"]+)"',open(S+p,encoding='utf8').read())
        if not m or m[1]!=u: bad.append(f'{p}: o ultimo artigo ({u}) nao esta em destaque')
pags=[S+'/index.html',S+'/en/index.html']+glob.glob(S+'/blog/*.html')+glob.glob(S+'/en/blog/*.html')+glob.glob(S+'/ferramentas/*.html')+glob.glob(S+'/en/tools/*.html')
B=b.B; arq=lambda u: S+(u+'index.html' if u=='/' else u if '.' in u.split('/')[-1] else u+'.html' if os.path.exists(S+u+'.html') else u+'/index.html')
for p in pags:
    h=open(p,encoding='utf8').read()
    for u in re.findall(r'(?:href|src|poster)="(/[^"#/][^"#]*|/)(?:#[^"]*)?"',h):
        if not os.path.exists(arq(u)): bad.append(f'{p}: link quebrado {u}')
    # imagem de pagina e sempre WebP (JPG so em og:image, para a previa do link)
    for t in re.findall(r'<(?:img|video)[^>]*>',h):
        for u in re.findall(r'(?:src|poster)="([^"]+)"',t):
            if re.search(r'\.(jpe?g|png)$',u): bad.append(f'{p}: imagem fora de WebP {u}')
        for u in re.findall(r'(/\S+\.webp) \d+w',t):
            if not os.path.exists(S+u): bad.append(f'{p}: imagem quebrada {u}')
    for i in re.findall(r'href="#([^"]+)"',h):
        if f'id="{i}"' not in h: bad.append(f'{p}: ancora {i}')
    for x in re.findall(r'ld\+json">\n(.*?)\n</script>',h,re.S): json.loads(x)
    if not(h.count('"zw9dc4lizg"')==1 and h.count("'init', '29353461717657229'")==1 and h.count("gtag('config'")==1): bad.append(p+': medicao')
    # paginas em ingles: valores em dolar e sem agendamento de conversa ao vivo
    if '/en/' in p:
        corpo=re.sub(r'<script(?! type="application/ld).*?</script>','',h,flags=re.S)
        if 'R$' in corpo or 'BRL' in corpo: bad.append(p+': valor em reais na pagina em ingles (use US$)')
        if 'calendly' in corpo.lower(): bad.append(p+': link de agendamento na pagina em ingles')
    can=re.findall(r'rel="canonical" href="([^"]+)"',h)
    if len(can)!=1 or os.path.realpath(arq(can[0][len(B):] or '/'))!=os.path.realpath(p): bad.append(p+': canonical')
    # hreflang: ida e volta
    alt=dict(re.findall(r'hreflang="(pt-BR|en|x-default)" href="(https[^"]+)"',h))
    if alt:
        if can[0] not in (alt['pt-BR'],alt['en']): bad.append(p+': hreflang nao inclui a propria pagina')
        for u in (alt['pt-BR'],alt['en']):
            o=dict(re.findall(r'hreflang="(pt-BR|en|x-default)" href="(https[^"]+)"',open(arq(u[len(B):] or '/'),encoding='utf8').read()))
            if o!=alt: bad.append(p+': hreflang sem retorno em '+u)
print('\n'.join(bad)); print('problemas:',len(bad))
