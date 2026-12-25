# Gera as paginas de /blog a partir dos arquivos NN-slug.md desta pasta.
# Artigo novo = novo .md (proximo numero, com data: AAAA-MM-DD) + foto 1200x860 em ../blog/<img>.jpg
# Rodar dentro de _blog: python3 build.py && python3 conferir.py
import re,glob,os,json,html,sys,shutil
B="https://portfolio-pedro-lima.vercel.app"; 
OUT= ("../site" if os.path.isdir('img') else '..')
FONT='<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,700;12..96,800&family=Newsreader:opsz,wght@6..72,400;6..72,600&display=swap" rel="stylesheet">'
def inl(t):
    t=html.escape(t,quote=False)
    t=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',t)
    def l(m):
        u=m[2]; return f'<a href="{u}" rel="noopener" target="_blank">{m[1]}</a>' if u.startswith('http') else f'<a href="/blog/{u}">{m[1]}</a>'
    return re.sub(r'\[([^\]]+)\]\(((?:[^()\s]|\([^()]*\))+)\)',l,t)
def slugf(f): return re.sub(r'^\d+-','',os.path.basename(f)[:-3])
def sid(t):
    import unicodedata
    t=unicodedata.normalize('NFD',t).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+','-',t).strip('-')
def parse(f):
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
A=[parse(f) for f in sorted(glob.glob('artigos/*.md') or glob.glob('[0-9]*.md'))]
def top(cur): return '<header class="top"><div class="wrap"><a class="brand" href="/">Pedro Lima</a><a class="opt" href="/#resultados">Resultados</a><a class="opt" href="/#servicos">Serviços</a><a class="opt" href="/#avaliacoes">Avaliações</a><a class="opt" href="/#sobre">Sobre</a><a href="/blog" aria-current="page">Blog</a><a class="btn" href="/#contato" data-cta="topo">Pedir orçamento</a></div></header>'
CTA='<section class="cta"><div class="wrap"><h2>Vamos ver onde a sua venda está travando?</h2><div><p>Conte o que você vende. Eu estudo o caso e respondo por e-mail em até um dia útil.</p><a class="btn" href="/#contato" data-cta="fim">Pedir orçamento</a></div></div></section>'
FOOT='<footer><div class="wrap"><span>Pedro Lima. Copy, estratégia, tráfego e vídeo.</span><span><a href="/">Voltar ao portfólio</a></span></div></footer>'
def meta(a): return f'<span class="meta"><b>{a["cat"]}</b> {a["min"]} min de leitura</span>'
def pic(a,lazy=True): return f'<img src="/blog/{a["img"]}.jpg" width="1200" height="860" alt="{html.escape(a["alt"])}"{" loading=lazy" if lazy else ""}>'
def card(a): return f'<a class="card" data-cat="{a["cat"]}" href="/blog/{a["slug"]}">{pic(a)}{meta(a)}<h3>{a["titulo"]}</h3><p>{a["desc"]}</p></a>'
A.sort(key=lambda a:a['data'],reverse=True)  # mais novo primeiro; no mesmo dia vale a ordem do numero
by={a['slug']:a for a in A}; d=A[0]; rest=A[1:]
cats=['Histórias','Guias','Nichos','IA e futuro']
LIST=f'''<main><div class="wrap">
<div class="intro"><h1>O que faz alguém <span class="mark">comprar</span>.</h1></div>
<a class="lead" data-cat="{d["cat"]}" href="/blog/{d["slug"]}">{pic(d,False)}<div>{meta(d)}<h2>{d["titulo"]}</h2><p>{d["desc"]}</p></div></a>
<div class="tabs" role="group" aria-label="Filtrar por assunto"><button type="button" data-f="" aria-pressed="true">Todos</button>{''.join(f'<button type="button" data-f="{c}" aria-pressed="false">{c}</button>' for c in cats)}</div>
<div class="grid" id="lista-artigos">
{chr(10).join(card(a) for a in rest)}
</div></div></main>{CTA}'''
FILT='''<script>
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  document.querySelectorAll('#lista-artigos .card').forEach(c=>c.hidden=!!b.dataset.f&&c.dataset.cat!==b.dataset.f);
}));
</script>'''
def rel(a):
    r=[x for x in A if x['cat']==a['cat'] and x is not a]+[x for x in A if x['cat']!=a['cat']]; return r[:3]
MES='janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split()
def dt(D):
    y,m,x=D.split('-'); return f' <time datetime="{D}">{int(x)} de {MES[int(m)-1]} de {y}</time>'
def art(a):
    src=f'<div class="src"><b>Fontes</b><ul>{"".join("<li>"+inl(x)+"</li>" for x in a["fontes"])}</ul></div>' if a['fontes'] else ''
    return f'''<main><article><div class="wrap">
<header class="ahead"><span class="meta"><a href="/blog">Blog</a> <b>{a["cat"]}</b> {a["min"]} min de leitura{dt(a["data"])}</span><h1>{a["titulo"]}</h1><p>{a["desc"]}</p></header>
<figure>{pic(a,False)}<figcaption>{a["credito"]}</figcaption></figure>
<div class="agrid"><nav class="toc" aria-label="Neste artigo"><b>Neste artigo</b>{"".join(f'<a href="#{i}">{html.escape(t)}</a>' for i,t in a["toc"])}</nav>
<div class="body"><div class="short"><b class="k">Em resumo</b><p>{inl(a["curta"])}</p></div>
{a["html"]}
{src}
<div class="who"><img src="/pedro.jpg" width="76" height="76" alt="Pedro Lima" loading="lazy"><div><b>Pedro Lima</b><span>Copywriter e estrategista de marketing no Rio de Janeiro. Escreve páginas de venda, anúncios e roteiros.</span></div></div>
</div><i></i></div>
<section class="more"><h2>Continue lendo</h2><div class="grid">{"".join(card(x) for x in rel(a))}</div></section>
</div></article></main>{CTA}'''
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
def page(t,desc,path,body,img,ld,vc=''):
    e=html.escape
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(t)} | Pedro Lima</title>
<meta name="description" content="{e(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{B}{path}">
<meta property="og:type" content="{'article' if vc else 'website'}">
<meta property="og:site_name" content="Pedro Lima">
<meta property="og:url" content="{B}{path}">
<meta property="og:title" content="{e(t)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{B}/blog/{img}.jpg">
<meta property="og:locale" content="pt_BR">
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
{top(0)}
{body}
{FOOT}
</body>
</html>
'''
AU={"@type":"Person","@id":B+"/#pedro","name":"Pedro Lima","url":B+"/"}
def build():
    o=OUT+'/blog'; os.makedirs(o,exist_ok=True); [shutil.copy(f,o) for f in glob.glob('img/*.jpg')]; os.path.exists('blog.css') and shutil.copy('blog.css',o)
    desc="Histórias reais e guias práticos de copywriting, marca, marketing com IA e marketing para nichos."
    open(o+'/index.html','w').write(page("Blog de copywriting e marketing",desc,'/blog',LIST+FILT,d['img'],{"@context":"https://schema.org","@type":"Blog","name":"Blog de Pedro Lima","url":B+"/blog","inLanguage":"pt-BR","author":AU}))
    for a in A:
        p=f'/blog/{a["slug"]}'
        bp={"@type":"BlogPosting","headline":a['titulo'],"description":a['desc'],"image":f'{B}/blog/{a["img"]}.jpg',"mainEntityOfPage":B+p,"inLanguage":"pt-BR","articleSection":a['cat'],"author":AU}
        bp.update(datePublished=a['data'],dateModified=a.get('atualizado',a['data']))
        ld={"@context":"https://schema.org","@graph":[bp,{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":n+1,"name":x,"item":B+y} for n,(x,y) in enumerate([("Início","/"),("Blog","/blog"),(a['titulo'],p)])]}]}
        if a['faq']: ld['@graph'].append({"@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":t}} for q,t in a['faq']]})
        vc="fbq('track','ViewContent',%s);\n"%json.dumps({"content_name":a['titulo'],"content_category":a['cat']},ensure_ascii=False)
        open(o+p[5:]+'.html','w').write(page(a['titulo'],a['desc'],p,art(a),a['img'],ld,vc))
    ul=[('/',A[0]['data']),('/blog',A[0]['data'])]+[(f'/blog/{a["slug"]}',a.get('atualizado',a['data'])) for a in A]
    open(OUT+'/sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{B}{u}</loc><lastmod>{t}</lastmod></url>\n' for u,t in ul)+'</urlset>\n')
    # os 3 artigos mais novos na secao "Do blog" da pagina inicial (nao mexe em mais nada)
    h=OUT+'/index.html'
    if os.path.exists(h):
        t=open(h,encoding='utf8',newline='').read(); c=''.join(f'<a class="post" href="/blog/{x["slug"]}"><img src="/blog/{x["img"]}.jpg" width="1200" height="860" loading="lazy" alt="{html.escape(x["alt"])}"><b>{x["cat"]}</b><h3>{x["titulo"]}</h3></a>' for x in A[:3])
        n,k=re.subn(r'(<div class="posts">).*?(</div>)',lambda m:m[1]+c+m[2],t,flags=re.S); assert k==1,'secao Do blog nao encontrada em index.html'
        open(h,'w',encoding='utf8',newline='').write(n)
if __name__=='__main__': build(); print(len(A),'artigos')
