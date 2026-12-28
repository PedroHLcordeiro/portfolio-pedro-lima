# Gera as paginas de /blog a partir dos arquivos NN-slug.md desta pasta.
# Artigo novo = novo .md (proximo numero, com data: AAAA-MM-DD) + foto: python3 foto.py ORIGINAL_GRANDE nome-curto (WebP em 1200 e 2200 px + JPG so para previa de link)
# Versao em ingles = en/NN-slug-em-ingles.md com a linha "pt: slug-em-portugues" (mesma foto, mesma data).
# A inicial em ingles (/en) sai de ../index.html + home-en.json. Nao edite ../en/ na mao.
# Link para ferramenta do site = caminho inteiro: [texto](/ferramentas/calculadora-de-roas) em portugues, [texto](/en/tools/roas-calculator) em ingles.
# Rodar dentro de _blog: python3 build.py && python3 conferir.py
import re,glob,os,json,html,sys,shutil
B="https://portfolio-pedro-lima.vercel.app"; 
OUT= ("../site" if os.path.isdir('img') else '..')
FONT='<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,700;12..96,800&family=Newsreader:opsz,wght@6..72,400;6..72,600&display=swap" rel="stylesheet">'
BASE='/blog'
def inl(t):
    t=html.escape(t,quote=False)
    t=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',t)
    def l(m):
        u=m[2]; return f'<a href="{u}" rel="noopener" target="_blank">{m[1]}</a>' if u.startswith('http') else f'<a href="{u}">{m[1]}</a>' if u.startswith('/') else f'<a href="{BASE}/{u}">{m[1]}</a>'
    return re.sub(r'\[([^\]]+)\]\(((?:[^()\s]|\([^()]*\))+)\)',l,t)
def slugf(f): return re.sub(r'^\d+-','',os.path.basename(f)[:-3])
def sid(t):
    import unicodedata
    t=unicodedata.normalize('NFD',t).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+','-',t).strip('-')
def parse(f,lang='pt'):
    global BASE; BASE='/blog' if lang=='pt' else '/en/blog'
    h,b=open(f,encoding='utf8').read().split('\n---\n',1); a=dict(l.split(': ',1) for l in h.split('\n') if l.strip()); a['slug']=slugf(f); a['faq']=[]
    b,_,s=b.partition('\nfontes:\n'); a['fontes']=[x for x in s.split('\n') if x.strip()]
    out=[];toc=[];lst=None;pre=None;first=True
    def close():
        nonlocal lst
        if lst: out.append(f'</{lst}>'); lst=None
    for l in b.split('\n'):
        if l.startswith('```'):
            if pre is None: close(); pre=[]
            else: out.append('<pre>'+html.escape('\n'.join(pre))+'</pre>'); pre=None
            continue
        if pre is not None: pre.append(l); continue
        if not l.strip(): continue
        m=re.match(r'(- |\d+\. )(.*)',l)
        if m:
            k='ul' if m[1]=='- ' else 'ol'
            if lst!=k: close(); out.append(f'<{k}>'); lst=k
            out.append(f'<li>{inl(m[2])}</li>'); continue
        close()
        if l.startswith('? '): q=l[2:]; out.append(f'<h3>{inl(q)}</h3>'); a['faq'].append([q,'']); continue
        if a['faq'] and not a['faq'][-1][1] and not l.startswith(('## ','> ')): a['faq'][-1][1]=re.sub(r'<[^>]+>','',inl(l))
        if l.startswith('## '): i=sid(l[3:]); toc.append((i,l[3:])); out.append(f'<h2 id="{i}">{inl(l[3:])}</h2>')
        elif l.startswith('> '): out.append(f'<blockquote><span>{inl(l[2:])}</span></blockquote>')
        else: out.append(f'<p{" class=first" if first else ""}>{inl(l)}</p>'); first=False
    close(); a['html']='\n'.join(out); a['toc']=toc; a['min']=max(2,round(len(b.split())/200)); return a
T={'pt':dict(html='pt-BR',og='pt_BR',home='/',blog='/blog',fer=('/ferramentas','Ferramentas'),cats=['Histórias','Guias','Nichos','IA e futuro'],
 nav=[('resultados','Resultados'),('servicos','Serviços'),('avaliacoes','Avaliações'),('sobre','Sobre')],cta='Pedir orçamento',min='min de leitura',
 h1='O que faz alguém <span class="mark">comprar</span>.',filt='Filtrar por assunto',all='Todos',toc='Neste artigo',short='Em resumo',src='Fontes',more='Continue lendo',inicio='Início',
 who='Copywriter e estrategista de marketing no Rio de Janeiro. Escreve páginas de venda, anúncios e roteiros.',
 ch='Vamos ver onde a sua venda está travando?',cp='Conte o que você vende. Eu estudo o caso e respondo por e-mail em até um dia útil.',
 foot='Pedro Lima. Copy, estratégia, tráfego e vídeo.',back='Voltar ao portfólio',idioma='Idioma',
 bt='Blog de copywriting e marketing',bd='Histórias reais e guias práticos de copywriting, marca, marketing com IA e marketing para nichos, com fontes para você conferir.',bn='Blog de Pedro Lima'),
'en':dict(html='en',og='en_US',home='/en',blog='/en/blog',fer=('/en/tools','Tools'),cats=['Stories','Guides','Niches','AI and future'],
 nav=[('resultados','Results'),('servicos','Services'),('avaliacoes','Reviews'),('sobre','About')],cta='Get a quote',min='min read',
 h1='What makes someone <span class="mark">buy</span>.',filt='Filter by topic',all='All',toc='In this article',short='In short',src='Sources',more='Keep reading',inicio='Home',
 who='Copywriter and marketing strategist in Rio de Janeiro. Writes sales pages, ads and scripts.',
 ch='Shall we find where your sale is getting stuck?',cp='Tell me what you sell. I study the case and reply by email within one business day.',
 foot='Pedro Lima. Copy, strategy, paid traffic and video.',back='Back to portfolio',idioma='Language',
 bt='Copywriting and marketing blog',bd='True stories and practical guides on copywriting, branding and marketing with AI, always with sources you can check yourself.',bn="Pedro Lima's blog")}
def load(p,lang):
    A=[parse(f,lang) for f in sorted(glob.glob(p))]
    for a,f in zip(A,sorted(glob.glob(p))): a['lang']=lang; a['num']=int(re.match(r'\d+',os.path.basename(f))[0])
    # O ultimo artigo postado vem sempre primeiro (e em destaque). No mesmo dia, ganha o maior numero.
    # Os dez primeiros (25/12/2026) entraram juntos e ficam na ordem original.
    A.sort(key=lambda a:(a['data'],a['num'] if a['data']>'2026-12-25' else -a['num']),reverse=True)
    return A
A=load('[0-9]*.md','pt'); E=load('en/[0-9]*.md','en'); SETS={'pt':A,'en':E}
by={a['slug']:a for a in A}
for e in E: by[e['pt']]['par']=e; e['par']=by[e['pt']]
def url(a): return f'{T[a["lang"]]["blog"]}/{a["slug"]}'
def langs(l,pt,en):
    c=lambda k:' aria-current="true"' if l==k else ''
    return f'<nav class="lang" aria-label="{T[l]["idioma"]}"><a href="{pt}" lang="pt-BR" hreflang="pt-BR" title="Português"{c("pt")}>PT</a><a href="{en}" lang="en" hreflang="en" title="English"{c("en")}>EN</a></nav>'
def alt(pt,en): return ''.join(f'<link rel="alternate" hreflang="{h}" href="{B}{u}">\n' for h,u in (('pt-BR',pt),('en',en),('x-default',en)))
def top(l,pt,en):
    t=T[l]; h=t['home'].rstrip('/')
    return f'<header class="top"><div class="wrap"><a class="brand" href="{t["home"]}">Pedro Lima</a>'+''.join(f'<a class="opt" href="{h}/#{i}">{n}</a>' if l=='pt' else f'<a class="opt" href="{h}#{i}">{n}</a>' for i,n in t['nav'])+f'<a href="{t["blog"]}" aria-current="page">Blog</a><a href="{t["fer"][0]}">{t["fer"][1]}</a>{langs(l,pt,en)}<a class="btn" href="{h}{"/" if l=="pt" else ""}#contato" data-cta="topo">{t["cta"]}</a></div></header>'
def cta(l):
    t=T[l]; return f'<section class="cta"><div class="wrap"><h2>{t["ch"]}</h2><div><p>{t["cp"]}</p><a class="btn" href="{"/" if l=="pt" else "/en"}#contato" data-cta="fim">{t["cta"]}</a></div></div></section>'
def foot(l): t=T[l]; return f'<footer><div class="wrap"><span>{t["foot"]}</span><span><a href="{t["home"]}">{t["back"]}</a></span></div></footer>'
def meta(a): return f'<span class="meta"><b>{a["cat"]}</b> {a["min"]} {T[a["lang"]]["min"]}</span>'
# Imagem das paginas: sempre WebP, com a versao de 2200 px para telas de alta definicao
SZ={'art':'(max-width:1180px) calc(100vw - 40px), 1124px','lead':'(max-width:760px) calc(100vw - 40px), 612px','card':'(max-width:560px) calc(100vw - 40px), (max-width:960px) 50vw, 355px','post':'(max-width:760px) calc(100vw - 40px), 355px'}
def img(a,tipo,lazy=True): i=a['img']; return f'<img src="/blog/{i}.webp" srcset="/blog/{i}.webp 1200w, /blog/{i}-2200.webp 2200w" sizes="{SZ[tipo]}" width="1200" height="860" alt="{html.escape(a["alt"])}"{" loading=lazy" if lazy else ""}>'
def card(a): return f'<a class="card" data-cat="{a["cat"]}" href="{url(a)}">{img(a,"card")}{meta(a)}<h3>{a["titulo"]}</h3><p>{a["desc"]}</p></a>'
FILT='''<script>
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  document.querySelectorAll('#lista-artigos .card').forEach(c=>c.hidden=!!b.dataset.f&&c.dataset.cat!==b.dataset.f);
}));
</script>'''
def lista(l):
    t=T[l]; S=SETS[l]; d=S[0]; cats=[c for c in t['cats'] if any(a['cat']==c for a in S)]
    return f"""<main><div class="wrap">
<div class="intro"><h1>{t["h1"]}</h1></div>
<a class="lead" data-cat="{d["cat"]}" href="{url(d)}">{img(d,"lead",False)}<div>{meta(d)}<h2>{d["titulo"]}</h2><p>{d["desc"]}</p></div></a>
<div class="tabs" role="group" aria-label="{t["filt"]}"><button type="button" data-f="" aria-pressed="true">{t["all"]}</button>{''.join(f'<button type="button" data-f="{c}" aria-pressed="false">{c}</button>' for c in cats)}</div>
<div class="grid" id="lista-artigos">
{chr(10).join(card(a) for a in S[1:])}
</div></div></main>{cta(l)}"""+FILT
def rel(a):
    S=SETS[a['lang']]; r=[x for x in S if x['cat']==a['cat'] and x is not a]+[x for x in S if x['cat']!=a['cat']]; return r[:3]
MES={'pt':'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(),'en':'January February March April May June July August September October November December'.split()}
def dt(a):
    D=a['data']; y,m,x=D.split('-'); M=MES[a['lang']][int(m)-1]
    return f' <time datetime="{D}">'+(f'{int(x)} de {M} de {y}' if a['lang']=='pt' else f'{M} {int(x)}, {y}')+'</time>'
def art(a):
    t=T[a['lang']]
    src=f'<div class="src"><b>{t["src"]}</b><ul>{"".join("<li>"+inl(x)+"</li>" for x in a["fontes"])}</ul></div>' if a['fontes'] else ''
    return f"""<main><article><div class="wrap">
<header class="ahead"><span class="meta"><a href="{t["blog"]}">Blog</a> <b>{a["cat"]}</b> {a["min"]} {t["min"]}{dt(a)}</span><h1>{a["titulo"]}</h1><p>{a["desc"]}</p></header>
<figure>{img(a,"art",False)}<figcaption>{a["credito"]}</figcaption></figure>
<div class="agrid"><nav class="toc" aria-label="{t["toc"]}"><b>{t["toc"]}</b>{"".join(f'<a href="#{i}">{html.escape(x)}</a>' for i,x in a["toc"])}</nav>
<div class="body"><div class="short"><b class="k">{t["short"]}</b><p>{inl(a["curta"])}</p></div>
{a["html"]}
{src}
<div class="who"><img src="/pedro.webp" width="76" height="76" alt="Pedro Lima" loading="lazy"><div><b>Pedro Lima</b><span>{t["who"]}</span></div></div>
</div><i></i></div>
<section class="more"><h2>{t["more"]}</h2><div class="grid">{"".join(card(x) for x in rel(a))}</div></section>
</div></article></main>{cta(a["lang"])}"""
# Aviso discreto: so aparece para quem caiu na pagina do outro idioma. Nunca redireciona sozinho (o Google desaconselha).
AVISO="""<script>
(function(){var en=document.documentElement.lang==='en',pt=/^pt/i.test(navigator.language||'');if(en!==pt)return;
var l=document.querySelector('link[rel=alternate][hreflang="'+(en?'pt-BR':'en')+'"]');if(!l)return;
try{if(localStorage.getItem('pl-aviso'))return}catch(e){}
var d=document.createElement('div');d.setAttribute('data-nosnippet','');d.lang=en?'pt-BR':'en';
d.style.cssText='background:#12233D;color:#fff;font-size:15px;line-height:1.4;padding:10px 20px;display:flex;gap:16px;justify-content:center;align-items:center';
var a=document.createElement('a');a.href=new URL(l.href).pathname;a.textContent=en?'Ver esta página em português':'Read this page in English';a.style.cssText='color:#fff;font-weight:600;padding:6px 0';
var b=document.createElement('button');b.type='button';b.textContent='×';b.setAttribute('aria-label',en?'Fechar aviso':'Dismiss');b.style.cssText='background:none;border:0;color:#fff;font-size:22px;line-height:1;padding:6px 10px;cursor:pointer';
b.onclick=function(){d.remove();try{localStorage.setItem('pl-aviso','1')}catch(e){}};
d.append(a,b);document.body.prepend(d)})();
</script>"""
MED='''<!-- Medição: os mesmos códigos do portfólio -->
<script type="text/javascript">
(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "zw9dc4lizg");
clarity("set","area","blog");
</script>
<script>
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '29353461717657229');
fbq('track', 'PageView');
%s</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=AW-18039279277"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'AW-18039279277');
document.addEventListener('click',function(e){var a=e.target.closest('[data-cta]');if(!a)return;var p={posicao:a.dataset.cta,pagina:location.pathname};fbq('trackCustom','BlogPedirOrcamento',p);gtag('event','blog_pedir_orcamento',p);clarity('event','blog_pedir_orcamento');});
</script>
'''
def tag(t): return t+' | Pedro Lima' if len(t)<=47 else t   # o Google corta perto de 60 letras
def page(l,t,desc,path,body,foto,ld,vc='',pt='/blog',en='/en/blog',par=True):
    e=html.escape
    return f"""<!DOCTYPE html>
<html lang="{T[l]["html"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(tag(t))}</title>
<meta name="description" content="{e(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{B}{path}">
{alt(pt,en) if par else ''}<meta property="og:type" content="{'article' if vc else 'website'}">
<meta property="og:site_name" content="Pedro Lima">
<meta property="og:url" content="{B}{path}">
<meta property="og:title" content="{e(t)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{B}/blog/{foto}.jpg">
<meta property="og:locale" content="{T[l]["og"]}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
{FONT}
<link rel="stylesheet" href="/blog/blog.css">
<script type="application/ld+json">
{json.dumps(ld,ensure_ascii=False)}
</script>
{MED%vc}</head>
<body>
{top(l,pt,en)}
{body}
{foot(l)}
{AVISO}
</body>
</html>
"""
AU={"@type":"Person","@id":B+"/#pedro","name":"Pedro Lima","url":B+"/"}
def w(f,t):
    os.makedirs(os.path.dirname(f),exist_ok=True); open(f,'w',encoding='utf8',newline='').write(t)
def rd(f): return open(f,encoding='utf8',newline='').read()
def posts(l): return ''.join(f'<a class="post" href="{url(x)}">{img(x,"post")}<b>{x["cat"]}</b><h3>{x["titulo"]}</h3></a>' for x in SETS[l][:3])
def um(p,r,t,flags=re.S):
    n,k=re.subn(p,r,t,flags=flags); assert k==1,(p,k); return n
def trad(t,d):
    """Troca o conteudo de cada elemento data-i18n pelo texto em ingles."""
    out='';i=0
    for m in iter(lambda: re.compile(r'<(\w+)[^>]*\sdata-i18n="([^"]+)"[^>]*>').search(t,i),None):
        tg,k=m[1],m[2]; n=1; p=m.end()
        for x in re.compile(rf'<(/?){tg}\b[^>]*>').finditer(t,m.end()):
            n+=-1 if x[1] else 1
            if n==0: p=x.start(); break
        assert n==0,k; assert k in d,f'falta a chave {k} em home-en.json'
        out+=t[i:m.end()]+d[k]; i=p
    return out+t[i:]
def home():
    f=OUT+'/index.html'; t=um(r'(<div class="posts">).*?(</div>)',lambda m:m[1]+posts('pt')+m[2],rd(f))
    t=um(r'(<!--aviso-idioma-->).*?(<!--/aviso-idioma-->)',lambda m:m[1]+AVISO+m[2],t); w(f,t)
    d=json.load(open('home-en.json',encoding='utf8')); X=d['_pagina']
    t=trad(t,d); t=um(r'(<div class="posts">).*?(</div>)',lambda m:m[1]+posts('en')+m[2],t)
    t=t.replace('href="/ferramentas">Ferramentas</a>','href="/en/tools">Tools</a>').replace('[href="/ferramentas"]','[href="/en/tools"]')
    t=t.replace('<html lang="pt-BR">','<html lang="en">').replace('href="/blog"','href="/en/blog"')
    t=um(r'<title>.*?</title>',lambda m:f'<title>{X["title"]}</title>',t)
    for n,v in (('name="description"',X['desc']),('property="og:title"',X['ogt']),('property="og:description"',X['desc']),('name="twitter:title"',X['ogt']),('name="twitter:description"',X['desc']),('property="og:url"',B+'/en'),('property="og:locale"','en_US'),('property="og:locale:alternate"','pt_BR'),('property="og:image:alt"',X['imgalt'])):
        t=um(rf'<meta {n} content="[^"]*">',lambda m:f'<meta {n} content="{html.escape(v)}">',t)
    t=um(r'<link rel="canonical" href="[^"]*">',lambda m:f'<link rel="canonical" href="{B}/en">',t)
    t=um(r'<nav class="lang".*?</nav>',lambda m:langs('en','/','/en'),t)
    for a,b in X['troca']:
        assert a in t,f'home-en.json: nao achei "{a}" na pagina inicial'; t=t.replace(a,b)
    ld=iter([X['negocio'],{"@context":"https://schema.org","@type":"FAQPage","inLanguage":"en","mainEntity":[{"@type":"Question","name":d[f'q{i}'],"acceptedAnswer":{"@type":"Answer","text":d[f'a{i}']}} for i in range(1,6)]}])
    t,k=re.subn(r'(<script type="application/ld\+json">\n).*?(\n</script>)',lambda m:m[1]+json.dumps(next(ld),ensure_ascii=False)+m[2],t,flags=re.S); assert k==2
    t=re.sub(r'\b(src|poster)="(?!/|https?:|data:)([^"]+)"',r'\1="/\2"',t); t=re.sub(r'src: "(?!/)',r'src: "/',t)
    w(OUT+'/en/index.html',t)
def build():
    for l in ('pt','en'):
        t=T[l]
        w(f'{OUT}{t["blog"]}/index.html',page(l,t['bt'],t['bd'],t['blog'],lista(l),SETS[l][0]['img'],{"@context":"https://schema.org","@type":"Blog","name":t['bn'],"url":B+t['blog'],"inLanguage":t['html'],"author":AU}))
        for a in SETS[l]:
            p=url(a); par=a.get('par'); pt=p if l=='pt' else url(par); en=(url(par) if par else '/en/blog') if l=='pt' else p
            bp={"@type":"BlogPosting","headline":a['titulo'],"description":a['desc'],"image":f'{B}/blog/{a["img"]}.webp',"mainEntityOfPage":B+p,"inLanguage":t['html'],"articleSection":a['cat'],"author":AU,"datePublished":a['data'],"dateModified":a.get('atualizado',a['data'])}
            ld={"@context":"https://schema.org","@graph":[bp,{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":n+1,"name":x,"item":B+y} for n,(x,y) in enumerate([(t['inicio'],t['home']),("Blog",t['blog']),(a['titulo'],p)])]}]}
            if a['faq']: ld['@graph'].append({"@type":"FAQPage","inLanguage":t['html'],"mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":x}} for q,x in a['faq']]})
            vc="fbq('track','ViewContent',%s);\n"%json.dumps({"content_name":a['titulo'],"content_category":a['cat']},ensure_ascii=False)
            w(f'{OUT}{p}.html',page(l,a['titulo'],a['desc'],p,art(a),a['img'],ld,vc,pt,en,bool(par)))
    home()
    u=lambda p,d,pt=None,en=None: f'  <url><loc>{B}{p}</loc><lastmod>{d}</lastmod>'+(''.join(f'<xhtml:link rel="alternate" hreflang="{h}" href="{B}{x}"/>' for h,x in (('pt-BR',pt),('en',en),('x-default',en))) if pt else '')+'</url>\n'
    n=A[0]['data']; ul=[u('/',n,'/','/en'),u('/en',n,'/','/en'),u('/blog',n,'/blog','/en/blog'),u('/en/blog',E[0]['data'],'/blog','/en/blog')]
    for a in A+E:
        q=a.get('par'); pt,en=(a,q) if a['lang']=='pt' else (q,a)
        ul.append(u(url(a),a.get('atualizado',a['data']),*((url(pt),url(en)) if q else ())))
    TL=[('/ferramentas','/en/tools'),('/ferramentas/auditoria-de-seo','/en/tools/seo-audit'),('/ferramentas/comparar-paginas','/en/tools/compare-pages'),('/ferramentas/calculadora-de-roas','/en/tools/roas-calculator')]
    ul+=[u(x,'2026-12-28',a,b) for a,b in TL for x in (a,b)]
    w(OUT+'/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+''.join(ul)+'</urlset>\n')
if __name__=='__main__': build(); print(len(A),'artigos em português,',len(E),'em inglês')
