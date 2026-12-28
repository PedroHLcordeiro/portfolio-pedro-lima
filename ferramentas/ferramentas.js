/* Regras e telas das ferramentas. Tudo roda no navegador; so a leitura do link passa por /api/ler. */
(()=>{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const limpa=s=>(s||'').replace(/\s+/g,' ').replace(/ ([.,;:!?])/g,'$1').trim();
const corta=(s,n=150)=>{s=limpa(s);return s.length>n?s.slice(0,n).replace(/\s\S*$/,'')+'…':s};
const palavras=s=>(s.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu)||[]);
const plural=(n,a,b)=>n+' '+(n===1?a:b);

/* transforma código ou texto puro em algo analisável */
function ler(fonte,info={}){
  const ehHtml=/<(html|body|div|section|h1|p|main|head)\b/i.test(fonte);
  let html=fonte;
  if(!ehHtml){
    const l=fonte.split(/\n+/).map(limpa).filter(Boolean);
    html='<body>'+l.map((t,i)=>i===0?`<h1>${esc(t)}</h1>`:`<p>${esc(t)}</p>`).join('')+'</body>';
  }
  const doc=new DOMParser().parseFromString(html,'text/html');
  const corpo=doc.body.cloneNode(true);
  const ctl=new Set($$('[aria-controls]',corpo).map(e=>e.getAttribute('aria-controls')));
  $$('script,style,noscript,template,svg,iframe,dialog,[hidden]',corpo).forEach(e=>{if(!(e.hidden&&ctl.has(e.id)))e.remove()});
  $$('br,small,b,strong,span',corpo).forEach(e=>e.after(' '));
  const blocos=[];
  const vis=new Set();
  $$('h1,h2,h3,h4,h5,h6,p,li,blockquote,figcaption,summary,dt,dd,td,button,a,label,b,strong,small,span,div',corpo).forEach(e=>{
    for(let q=e.parentElement;q;q=q.parentElement)if(vis.has(q))return;
    const tag=e.tagName.toLowerCase();
    if((tag==='div'||tag==='li'||tag==='td'||tag==='dd')&&$('h1,h2,h3,h4,p,li,div,button,ul',e))return;
    if((tag==='span'||tag==='b'||tag==='strong'||tag==='small')&&e.parentElement&&e.parentElement.closest('p,li,h1,h2,h3,h4,button,a,blockquote'))return;
    const t=limpa(e.textContent); if(!t)return;
    vis.add(e); blocos.push({tag,t,menu:!!e.closest('nav,header,footer')});
  });
  const conteudo=blocos.filter(b=>!b.menu||/^h1$/.test(b.tag));
  const texto=conteudo.map(b=>b.t).join('\n');
  return {ehHtml,doc,corpo,blocos,conteudo,texto,info,n:palavras(texto).length};
}
function trecho(p,re,blocos=p.conteudo){
  for(const b of blocos){const m=b.t.match(re); if(m){
    const i=Math.max(0,m.index-55), f=Math.min(b.t.length,m.index+m[0].length+75);
    return {antes:(i?'…':'')+b.t.slice(i,m.index),achado:m[0],depois:b.t.slice(m.index+m[0].length,f)+(f<b.t.length?'…':'')};
  }} return null;
}
const inteiro=t=>({antes:'',achado:corta(t,130),depois:''});
const L='(?<![\\p{L}])',R='(?![\\p{L}])', re=(s,f='iu')=>new RegExp(L+'(?:'+s+')'+R,f);

/* ---------- tipos de negócio: vocabulário, dúvidas esperadas e cuidados ---------- */
const TIPOS={
 saude:{nome:'Clínica ou saúde',voc:'cl[ií]nica|consult[óo]rio|pacientes?|tratament\\p{L}*|dentista|odonto\\p{L}*|implantes?|harmoniza\\p{L}*|est[ée]tica|fisioterap\\p{L}*|psic[óo]log\\p{L}*|m[ée]dic\\p{L}*|exames?|cirurgi\\p{L}*',
  duvidas:[['dor, medo ou recuperação','d[oó]i|dor|anestesia|recupera\\p{L}*|repouso|medo'],['convênio ou pagamento','conv[êe]nios?|plano de sa[úu]de|particular|parcel\\p{L}*|pagamento|cart[ãa]o'],['quem atende','crm|cro|crp|crefito|dra?\\.?|especialista|equipe'],['onde fica e horário','endere[çc]o|localiza\\p{L}*|hor[áa]rio|segunda a|estacionamento'],['quanto tempo leva','dura|dura[çc][ãa]o|sess[õo]es|minutos|dias']],
  aviso:'Em saúde, confira as regras do seu conselho antes de usar depoimento, preço ou antes e depois.'},
 direito:{nome:'Advocacia',voc:'advogad\\p{L}*|advocacia|jur[ií]dic\\p{L}*|processos?|direitos?|oab|indeniza\\p{L}*|trabalhista|previdenci\\p{L}*|div[óo]rcio|inss|a[çc][ãa]o judicial',
  duvidas:[['se a pessoa tem direito','tem direito|quem pode|se voc[êe]'],['documentos necessários','documentos?'],['quanto tempo leva','prazo|demora|quanto tempo|meses'],['honorários','honor[áa]rios|custos?|pagamento'],['quem atende','oab|s[óo]ci\\p{L}*|equipe|advogad\\p{L}* respons\\p{L}*']],
  aviso:'Na advocacia, a publicidade segue regras da OAB. Confira antes de usar preço, promessa de resultado ou depoimento.'},
 loja:{nome:'Loja virtual',voc:'carrinho|frete|comprar|estoque|tamanhos?|entrega|pe[çc]as?|cole[çc][ãa]o|loja|produtos?|cupom|pix|parcelas?|trocas?',
  duvidas:[['frete','frete'],['prazo de entrega','prazo|entrega em|dias [úu]teis|chega em'],['troca e devolução','trocas?|devolu[çc]\\p{L}*'],['pagamento','pix|cart[ãa]o|parcel\\p{L}*|boleto'],['medida, material ou ficha','tamanhos?|medidas?|material|composi[çc][ãa]o|dimens\\p{L}*']]},
 curso:{nome:'Curso ou infoproduto',voc:'cursos?|aulas?|m[óo]dulos?|alunos?|mentoria|certificado|matr[ií]cula|inscri[çc]\\p{L}*|turma|e-?book|acesso vital[ií]cio|b[ôo]nus|professor\\p{L}*',
  duvidas:[['garantia','garantia|reembolso|devolv\\p{L}*'],['tempo de acesso','acesso (?:vital[ií]cio|por|imediato|de)|vital[ií]cio'],['para quem não é','n[ãa]o [ée] para|para quem n[ãa]o'],['o que tem dentro','m[óo]dulos?|conte[úu]do program\\p{L}*|voc[êe] vai aprender|aulas?'],['quem ensina','professor\\p{L}*|quem sou|sobre (?:o|a) |ministrad\\p{L}*'],['certificado ou suporte','certificado|suporte|tira[- ]d[úu]vidas']]},
 imovel:{nome:'Imóveis',voc:'im[óo]ve\\p{L}*|apartamentos?|casas?|su[ií]tes?|quartos?|m²|metros quadrados|financiamento|constru\\p{L}*|incorporad\\p{L}*|condom[ií]nio|corretor\\p{L}*|lan[çc]amento|creci',
  duvidas:[['localização','localiza\\p{L}*|bairro|pr[óo]ximo|minutos d'],['metragem e plantas','m²|metros|plantas?|quartos?|su[ií]tes?'],['condições de pagamento','financiamento|entrada|parcel\\p{L}*|fgts'],['prazo de entrega','entrega|pronto para morar|obras?'],['documentação','registro|escritura|documenta\\p{L}*|creci']]},
 servico:{nome:'Serviço ou agência',voc:'or[çc]amento|servi[çc]os?|projetos?|consultoria|ag[êe]ncia|estrat[ée]gia|portf[óo]lio|clientes?|contrato|freelancer|escopo|marketing|software|sistema',
  duvidas:[['quanto custa','quanto custa|a partir de|r\\$|investimento|valores'],['prazo','prazo|em \\d+ dias|semanas?|entrega em'],['como funciona','como funciona|etapas?|passos?|processo'],['revisões ou suporte','revis[õo]es|ajustes|suporte|acompanhamento'],['pagamento e contrato','pagamento|contrato|entrada|parcel\\p{L}*']]},
 geral:{nome:'Geral',voc:'',duvidas:null}
};
function tipoDe(p){
  let m=['geral',0],v=0;const h=p.conteudo.filter(b=>/^h/.test(b.tag)).map(b=>b.t).join('\n')+' '+limpa($('title',p.doc)?.textContent);
  for(const k in TIPOS){if(k==='geral')continue;const r=re(TIPOS[k].voc,'giu');
    const u=x=>new Set((x.match(r)||[]).map(s=>s.toLowerCase().slice(0,6)));const n=u(p.texto).size+2*u(h).size;if(n>m[1]){v=m[1];m=[k,n]}else if(n>v)v=n}
  return m[1]>=4&&m[1]>v?m[0]:'geral';
}
/* ---------- famílias de sinais ---------- */
const S={
 resultado:'vend(?!edor)\\p{L}*|fatura\\p{L}*|lucr\\p{L}*|econom(?:iz|ia)\\p{L}*|cresc\\p{L}*|ganh\\p{L}*|aument\\p{L}*|reduz\\p{L}*|convert\\p{L}*|convers\\p{L}*|conquist\\p{L}*|recuper\\p{L}*|melhor(?:e|ar)|transform(?:e|ar)|elimin\\p{L}*|acab(?:e|ar) com|resolv\\p{L}*|receb(?:a|er)|aprend(?:a|er)|consig(?:a|am)|evit(?:e|ar)|emagre\\p{L}*|passar?|aprova\\p{L}*|proteg\\p{L}*|organiz\\p{L}*|simplifi\\p{L}*',
 semDor:'sem (?!(?:compromisso|juros)(?!\\p{L}))\\p{L}+|chega de|pare de|nunca mais|livre-se|de volta|de novo',
 numero:'\\d+',
 prazo:'em (?:at[ée] )?\\d+\\s?(?:minutos?|horas?|dias?|semanas?|meses|h)|hoje mesmo|no mesmo dia',
 publico:'para (?:empresas?|quem|voc[êe] que|advogad\\p{L}*|cl[ií]nicas?|m[ée]dic\\p{L}*|dentistas?|lojas?|m[ãa]es|pais|pequen\\p{L}*|m[ée]di[ao]s? empresas?|profissiona\\p{L}*|empreended\\p{L}*|neg[óo]cios?|marcas?|especialistas?|iniciantes?|corretor\\p{L}*|imobili[áa]ri\\p{L}*|restaurantes?|escolas?|fam[ií]lias?|estudantes?|concurseir\\p{L}*|times?|donos?|donas?|homens|mulheres|crian[çc]as|idosos)|se voc[êe] (?:tem|é|quer|vende|precisa|est[áa]|j[áa]|sente|perde|busca|n[ãa]o)|quem (?:quer|precisa|busca|sofre|j[áa]) ',
 voce:'voc[êe]s?|seus?|suas?'
};
const SAUDA=/^(?:home|in[ií]cio|p[aá]gina inicial|bem[- ]?vind|seja[sm]? (?:muito )?bem|ol[aá]|oi[,! ]|quem somos|sobre (?:n[oó]s|a empresa)|conhe[çc]a (?:a|o) (?:empresa|cl[ií]nica|nossa)|nossa (?:empresa|hist[óo]ria)|institucional|portf[óo]lio$)/i;
const CLICHE='excel[êe]ncia|qualidade e (?:compromisso|confian[çc]a)|alt[ií]ssima qualidade|alta qualidade|m[áa]xima qualidade|qualidade (?:garantida|incompar[áa]vel)|melhor(?:es)? (?:do|da) (?:mercado|regi[ãa]o|brasil)|l[ií]der(?:es)? (?:de|do|no) (?:mercado|segmento)|apaixonad\\p{L}* pelo que faz\\p{L}*|solu[çc][õo]es (?:completas|inovadoras|personalizadas|integradas|sob medida)|atendimento (?:diferenciado|humanizado|personalizado|de excel\\p{L}*)|equipe (?:altamente )?(?:qualificada|especializada|capacitada)|profissionais (?:altamente )?(?:qualificados|capacitados)|refer[êe]ncia (?:no|em|na)|foco no cliente|satisfa[çc][ãa]o (?:do cliente|garantida)|transform\\p{L}* vidas|pre[çc]o justo|[úu]ltima gera[çc][ãa]o|tecnologia de ponta|parceir\\p{L}* ideal|voc[êe] merece|leve (?:o )?seu neg[óo]cio (?:para|a)(?: um)? (?:o )?(?:pr[óo]ximo|outro) n[ií]vel|pr[óo]ximo n[ií]vel|fazer a diferen[çc]a|compromisso com (?:a|o) \\p{L}+|miss[ãa]o [ée]';
const PRESSAO='[úu]ltimas (?:vagas|unidades|horas)|s[óo] hoje|somente hoje|imperd[ií]vel|corra|vai acabar|n[ãa]o perca|[úu]ltima chance|oferta rel[âa]mpago|vagas? limitadas?|por tempo limitado';
const BENEF='para que voc[êe]|para voc[êe] (?:\\p{L}+r)|assim,? voc[êe]|voc[êe] (?:consegue|recebe|ganha|economiza|passa a|deixa de|n[ãa]o precisa|pode|vai|sai|fica|sabe)|sem (?:precisar|ter que|depender|perder|gastar)|isso (?:significa|quer dizer|evita|faz)|e com isso|com isso,? (?:voc[êe]|o|a|os|as|seu|sua) |e o seu \\p{L}+|resultado:|na pr[áa]tica';
const DOR='cansad\\p{L}*|perd(?:e|endo|er|em)|sem tempo|dificuldade\\p{L}*|dor(?:es)?|medo|problemas?|n[ãa]o consegu\\p{L}*|demor\\p{L}*|parad[oa]s?|travad\\p{L}*|trava\\p{L}*|frustr\\p{L}*|preocupa\\p{L}*|bagun[çc]a|desperd[ií]\\p{L}*|caro demais|n[ãa]o (?:vende|funciona|aparece|sai|chega|responde\\p{L}*)|inseguran[çc]a|vergonha|atras\\p{L}*|estress\\p{L}*|sobrecarreg\\p{L}*';
const DIFER='diferente d\\p{L}+|ao contr[áa]rio|em vez d\\p{L}+|[úu]nic[oa]s? (?:que|a|do|da|em|com)|só (?:aqui|nós|a gente)|por que (?:a gente|n[óo]s|escolher|contratar|comigo|conosco|comprar)|o que (?:nos|me) diferencia|enquanto (?:outr\\p{L}*|a maioria)|a maioria d\\p{L}+|n[ãa]o fazemos|nosso m[ée]todo|meu m[ée]todo';
const ACAO=re('pe[çc]a|pedir|fal(?:e|ar)|compr(?:e|ar)|quero|agend(?:e|ar)|marcar|marque|garant(?:a|ir)|baix(?:e|ar)|assin(?:e|ar)|come[çc](?:e|ar)|solicit(?:e|ar)|cham(?:e|ar)|inscrev\\p{L}*|receb(?:a|er)|reserv(?:e|ar)|contrat(?:e|ar)|test(?:e|ar)|experiment(?:e|ar)|matricul\\p{L}*|fa[çc]a (?:seu|sua|um)|adicion(?:e|ar)|simul(?:e|ar)|calcul(?:e|ar)|vis(?:ite|itar)|consult(?:e|ar)|tir(?:e|ar) (?:suas?|minhas?)');
const FRACA=/^(?:enviar|saiba mais|saber mais|clique aqui|leia mais|ler mais|ver mais|veja mais|confira|acesse|acessar|submit|ok|continuar|pr[óo]ximo|aqui|mais informa[çc][õo]es|detalhes)[.!»>→ ]*$/i;
const FALA=re('recomend\\p{L}*|indic(?:o|amos)|excelente|gostei|gostamos|ador(?:ei|amos)|am(?:ei|amos)|obrigad\\p{L}|super|atencios\\p{L}*|profissionalismo|surpre\\p{L}*|satisfeit\\p{L}*|contrat(?:ei|amos)|consegui(?:mos)?|agrade[çc]\\p{L}*|aprendi|gra[çc]as a|me ajud\\p{L}*|nos ajud\\p{L}*|voltarei|comprei|fiz|cheguei|minha vida|meu neg[óo]cio|nossa empresa');

function vender(p,tipoForcado){
  const tipo=tipoForcado&&TIPOS[tipoForcado]?tipoForcado:tipoDe(p), T=TIPOS[tipo], out=[], C=p.conteudo, n=C.length;
  const add=(g,id,nome,peso,st,tr,porque,como,sinais)=>out.push({g,id,nome,peso,st,tr,porque,como,sinais:sinais||[]});
  const h1=C.find(b=>b.tag==='h1'), tit=h1||C.find(b=>/^h/.test(b.tag)), iT=tit?C.indexOf(tit):0;
  const h2=C.findIndex((b,i)=>i>iT&&b.tag==='h2'), fimTopo=Math.min(n,Math.max(iT+4,Math.min(h2>0?h2:iT+12,iT+14))), topo=C.slice(0,fimTopo);
  const onde=t=>{const i=C.indexOf(t);return i<0?null:i/Math.max(1,n-1)}, pos=(rx,bl=C)=>bl.find(b=>rx.test(b.t));
  const G=['Primeira impressão','Argumento','Prova','Oferta','Dúvidas','Chamada e contato','Leitura'];

  /* 1 primeira impressão */
  const tt=tit?tit.t:'', nt=palavras(tt).length, sin=[];
  if(tit){for(const[k,l]of[['resultado','fala de resultado'],['semDor','promete tirar um incômodo'],['prazo','dá um prazo'],['publico','diz para quem é'],['voce','fala com “você”']])if(re(S[k]).test(tt))sin.push(l);if(/\d/.test(tt)&&!sin.includes('dá um prazo'))sin.push('tem número');if(/\?\s*$/.test(tt))sin.push('faz uma pergunta')}
  const saud=SAUDA.test(tt), cliT=re(CLICHE).test(tt), pts=sin.reduce((a,s)=>a+(/resultado|incômodo/.test(s)?2:1),0)-(cliT?1:0);
  add(0,'promessa','Promessa no título',3,!tit||saud?'falta':pts>=2?'tem':'parcial',tit?inteiro(tt):null,!tit?'Não achei título principal.':saud?'O título cumprimenta ou identifica a página, mas não promete nada.':pts>=2?'O título dá um motivo para continuar.':cliT?'O título usa uma frase que qualquer concorrente poderia usar.':'Não achei no título um resultado, um prazo ou um público. Ele pode ser bom mesmo assim: leia em voz alta e veja se fica claro o que a pessoa ganha.',pts>=2?'Teste outra versão com um número real.':'Junte dois sinais: o resultado que o cliente quer e para quem é, ou em quanto tempo.',sin.length?sin:['nenhum sinal encontrado no título']);
  add(0,'tamanho','Tamanho do título',1,!tit?'na':nt<3?'falta':nt<=14?'tem':nt<=20?'parcial':'falta',null,!tit?'Sem título para medir.':`O título tem ${plural(nt,'palavra','palavras')}.`,nt>14?'Corte até caber em duas linhas no celular. O resto vai para o subtítulo.':nt<3?'Está curto demais para dizer alguma coisa.':'Bom tamanho para ler de uma vez.',['de 3 a 14 palavras: tem','de 15 a 20: parcial']);
  const sub=C.slice(iT+1,iT+5).find(b=>/^(p|h2|h3|div|span)$/.test(b.tag)&&palavras(b.t).length>=7);const ns=sub?palavras(sub.t).length:0;
  add(0,'sub','Subtítulo que completa a promessa',2,sub?(ns<=45?'tem':'parcial'):'falta',sub?inteiro(sub.t):null,sub?`Logo abaixo do título há um texto com ${ns} palavras.`:'Depois do título, não achei uma frase explicando a oferta.',sub?(ns<=45?'Confira se ele acrescenta algo, em vez de repetir o título.':'Encurte: no celular, isso ocupa a primeira tela inteira.'):'Escreva uma frase com o que é, para quem é e como funciona.',['texto de 7 a 45 palavras logo após o título']);
  const rP=re(S.publico), pc=trecho(p,rP,topo), pq=pc||trecho(p,rP);
  add(0,'publico','Para quem é',2,pc?'tem':pq?'parcial':'falta',pq,pc?'O público aparece logo no começo.':pq?'O público só aparece mais abaixo.':'Não achei uma frase dizendo para quem é.',pc?'Se atende mais de um público, veja se cada um se acha no texto.':'Diga no começo algo como “para clínicas que…” ou “se você já anuncia e…”.',['frases como “para empresas”, “para quem…”, “se você tem…”']);
  /* botões */
  const L_=p.ehHtml?$$('a,button,input[type=submit],input[type=button]',p.corpo).filter(e=>!e.closest('nav')).map(e=>({t:limpa(e.textContent||e.value),h:e.getAttribute('href')||'',e})).filter(x=>x.t&&x.t.length<55):C.filter(b=>b.tag==='p'&&palavras(b.t).length<=7).map(b=>({t:b.t,h:'',b}));
  const verbo=s=>{const m=s.match(ACAO);return m&&palavras(s.slice(0,m.index)).length<=2?m[0].toLowerCase().split(' ')[0]:null}, bons=L_.filter(x=>verbo(x.t)&&palavras(x.t).length<=9&&!FRACA.test(x.t)&&!/\?$/.test(x.t)), fracos=L_.filter(x=>FRACA.test(x.t));
  const ordEl=p.ehHtml?$$('*',p.corpo):[], posB=x=>p.ehHtml?ordEl.indexOf(x.e)/Math.max(1,ordEl.length):onde(x.b);
  const pb=bons.map(posB), cedoB=pb.some(v=>v<.25);
  add(0,'botaocedo','Botão logo no começo',2,cedoB?'tem':bons.length?'parcial':'falta',bons[0]?inteiro(bons[0].t):null,cedoB?'Quem já chega decidido tem onde clicar.':bons.length?'O primeiro convite só aparece mais abaixo.':'Não achei um convite à ação.',cedoB?'Use neste botão a mesma ação do resto da página.':'Coloque o botão principal junto do título.',['verbo de ação em botão ou link no primeiro quarto da página']);
  const STOP=new Set('para como mais seus suas você voce isso esse esta este essa pelo pela quem quando onde sobre também entre cada todo toda todos todas muito fazer pode tudo nosso nossa nossos nossas sem com uma dos das que não mas por são ser tem está foi sua seu até meu minha bem-vindo bem-vinda bem-vindos trabalho'.split(' '));
  const cont={};palavras(p.texto.toLowerCase()).forEach(w=>{if(w.length>4&&!STOP.has(w)&&!/^\d/.test(w)){const k=w.slice(0,6);(cont[k]=cont[k]||{w,n:0}).n++}});
  const top6=Object.entries(cont).sort((a,b)=>b[1].n-a[1].n).slice(0,8), noTopo=top6.filter(([k])=>topo.some(b=>palavras(b.t.toLowerCase()).some(w=>w.startsWith(k))));
  add(0,'assunto','Dá para saber o que é vendido',2,p.n<60?'na':noTopo.length>=2?'tem':noTopo.length?'parcial':'falta',null,p.n<60?'Há pouco texto para comparar.':noTopo.length?`O começo já usa os temas da página: ${noTopo.slice(0,3).map(x=>x[1].w).join(', ')}.`:`A página fala de ${top6.slice(0,3).map(x=>x[1].w).join(', ')}, mas o começo não cita nada disso.`,noTopo.length>=2?'Peça para alguém de fora ler só o topo e dizer o que você vende.':'Traga o nome do que você vende para o título ou o subtítulo.',['compara as palavras mais usadas na página com as do começo']);

  /* 2 argumento */
  const dores=C.filter(b=>re(DOR).test(b.t)), dor=trecho(p,re(DOR));
  add(1,'dor','Problema do cliente',2,dores.length>=2?'tem':dores.length?'parcial':'falta',dor,dores.length>=2?`O texto toca no problema em ${dores.length} trechos.`:dores.length?'O problema aparece uma vez só.':'O texto vai direto para a empresa, sem falar do que incomoda o cliente.',dores.length>=2?'Use as palavras que o cliente usa, não o termo técnico.':'Descreva a situação que faz a pessoa procurar você hoje.',['palavras como perder, demorar, travado, medo, dificuldade']);
  const bens=C.filter(b=>re(BENEF).test(b.t)), ben=trecho(p,re(BENEF));
  add(1,'beneficio','Característica virando ganho',3,bens.length>=3?'tem':bens.length?'parcial':'falta',ben,bens.length?`${plural(bens.length,'trecho liga','trechos ligam')} a característica ao que muda para o cliente.`:'Achei características, mas não a ligação com o que muda para o cliente.',bens.length>=3?'Coloque o maior ganho primeiro.':'Depois de cada característica, complete: “e com isso você…”.',['“você consegue”, “sem precisar”, “com isso”, “assim você”']);
  const dif=trecho(p,re(DIFER));
  add(1,'diferenca','Motivo para escolher você',2,dif?'tem':'parcial',dif,dif?'A página se compara ou explica um jeito próprio.':'Não achei uma comparação ou um motivo de escolha. Se ele existe com outras palavras, ignore.',dif?'Confira se o concorrente não poderia dizer a mesma frase.':'Escreva: “diferente de…, aqui…”. Se não conseguir completar, falta posicionamento, não texto.',['“diferente de”, “em vez de”, “por que escolher”, “nosso método”']);
  const com=pos(re('como funciona|passo a passo|passo \\d|etapa \\d|(?:em )?(?:\\d|duas|tr[êe]s|quatro|cinco) (?:passos|etapas)|como (?:eu |n[óo]s )?trabalh(?:o|amos)|1[.ºª)] ')), ol=$$('ol',p.corpo).some(o=>o.children.length>=3);
  add(1,'passos','Como funciona',2,com||ol?'tem':'falta',com?inteiro(com.t):null,com||ol?'A pessoa sabe o que acontece depois que decide.':'Não achei as etapas do serviço ou da compra.',com||ol?'Três ou quatro passos bastam.':'Mostre em três passos o que acontece da conversa até a entrega.',['“como funciona”, passos ou lista numerada']);
  const inc=pos(re('inclu[ií]\\p{L}*|incluso|o que (?:vem|voc[êe] (?:recebe|leva|vai receber|vai aprender))|(?<!que )voc[êe] (?:recebe|leva)|entregas?:|o que est[áa] inclu\\p{L}*|conte[úu]do program\\p{L}*|ficha t[ée]cnica|o que eu fa[çc]o|nossos servi[çc]os')), li=$$('ul,ol',p.corpo).filter(u=>!u.closest('nav,header,footer')&&u.children.length>=3).length;
  add(1,'incluso','O que a pessoa recebe',2,inc&&(li||!p.ehHtml)?'tem':inc||li?'parcial':'falta',inc?inteiro(inc.t):null,inc?'Há uma indicação do que está na oferta.':li?'Há listas, mas nenhuma diz claramente o que está incluído.':'Não ficou claro o que a pessoa leva.',inc&&li?'Separe o que está incluído do que é cobrado à parte.':'Liste exatamente o que entra na oferta.',['“inclui”, “você recebe”, “o que vem” e listas']);
  const cl=[...new Set((p.texto.match(re(CLICHE,'giu'))||[]).map(s=>s.toLowerCase()))];
  add(1,'cliche','Frases que só servem para você',2,!cl.length?'tem':cl.length<=2?'parcial':'falta',cl.length?trecho(p,re(CLICHE)):null,cl.length?`Achei ${plural(cl.length,'frase pronta','frases prontas')}: ${cl.slice(0,4).join(', ')}.`:'Não achei as frases prontas mais comuns.',cl.length?'Troque cada uma por um fato: em vez de “equipe qualificada”, quantos anos, qual formação, quantos casos.':'Continue trocando adjetivo por fato.',['lista de frases como “excelência”, “equipe qualificada”, “soluções completas”']);

  /* 3 prova */
  const rN=/(?:mais de\s)?\+?\d[\d.,]*\+?\s?(?:mil |milh\p{L}+ )?(?:de\s)?(?:clientes|projetos|alunos|leads|vendas|anos|empresas|avalia\p{L}+|pacientes|visualiza\p{L}+|casos|obras|im[óo]veis|pedidos|atendimentos|cidades|pessoas|cadastros)|\d[\d.,]*\s?%(?!\s*(?:off|de desconto))|(?:R\$|US\$)\s?\d[\d.,]*\s?(?:mil|milh\p{L}+)|\d[\d.,]*\s?(?:mil|milh[õo]es)\b/iu, afirma=C.filter(b=>!/\?/.test(b.t)), num=trecho(p,rN,afirma), bN=pos(rN,afirma), qN=afirma.filter(b=>rN.test(b.t)).length;
  add(2,'numero','Número que comprova',2,qN>=2?'tem':qN?'parcial':'falta',num,qN>=2?`${qN} trechos usam número como prova.`:qN?'Só um trecho usa número como prova.':'A página afirma, mas não mede.',qN?'Diga de onde o número veio e em que período.':'Use um número real: anos, casos, prazo ou resultado. Se não tiver, não invente.',['quantidade + clientes, anos, projetos, %, mil. Preço não conta']);
  const fal=[...$$('blockquote,q',p.corpo).map(e=>({t:limpa(e.textContent),e})),...C.filter(b=>/^[“"]/.test(b.t)).map(b=>({t:b.t,b}))].filter(x=>palavras(x.t).length>=8), FG=new RegExp(FALA.source,'giu'), fala=fal.find(x=>FALA.test(x.t))||$$('[class*=testimonial i] p,[class*=depoimento i] p,[class*=testemunho i] p',p.corpo).map(e=>({t:limpa(e.textContent),e})).find(x=>palavras(x.t).length>=12)||C.filter(b=>b.tag==='p'&&palavras(b.t).length>=12&&new Set((b.t.match(FG)||[]).map(s=>s.toLowerCase())).size>=2).map(b=>({t:b.t,b}))[0], ter=trecho(p,re('depoiment\\p{L}*|avalia[çc][õo]es|o que (?:dizem|os (?:clientes|alunos|pacientes))|quem (?:j[áa] )?(?:comprou|contratou|fez)|estudo de caso|cases?|★+'));
  add(2,'terceiros','Fala de cliente',3,fala?'tem':ter?'parcial':'falta',fala?inteiro(fala.t):ter,fala?'Há uma fala que parece ser de cliente.':ter?'A página cita avaliações ou casos, mas não achei a fala de alguém em texto. Se for imagem, a ferramenta não lê.':'Só a empresa fala bem da empresa.',fala?'Prefira falas que contem o antes e o depois.':'Coloque uma frase real, com autorização de quem falou.',['texto entre aspas ou em bloco de depoimento, com sinais de opinião']);
  let ident=false;if(fala){const viz=fala.e?limpa((fala.e.closest('figure,li,article,div')||fala.e.parentElement).textContent).replace(fala.t,''):(C[C.indexOf(fala.b)+1]||{t:''}).t;ident=/\p{Lu}\p{L}+(?:\s(?:d[aeo]s?\s)?\p{Lu}\p{L}*\.?)?/u.test(viz)||/[—–-]\s*\p{Lu}\p{L}+/u.test(fala.t)}
  add(2,'quem','Depoimento com nome',1,!fala?'na':ident?'tem':'parcial',null,!fala?'Sem depoimento em texto para conferir.':ident?'A fala parece ter autor.':'Não achei nome ou cargo perto da fala.',ident?'Nome, cidade ou empresa deixam a prova mais forte.':'Mostre nome e contexto, se a pessoa autorizar.',['nome próprio perto da fala']);
  const op=[bN,fala&&(fala.b||C.find(b=>b.t.includes(fala.t.slice(0,30))))].filter(Boolean).map(onde).filter(v=>v!==null), o1=op.length?Math.min(...op):null;
  add(2,'provacedo','Prova na primeira metade',1,o1===null?'falta':o1<=.4?'tem':'parcial',null,o1===null?'Não há prova em texto na página.':o1<=.4?'A primeira prova aparece cedo.':`A primeira prova só aparece depois de ${Math.round(o1*100)}% da página.`,o1!==null&&o1<=.4?'Bom: muita gente não chega ao fim.':'Suba um número ou depoimento para perto do título.',['posição do primeiro número ou depoimento']);
  const cred=trecho(p,re('cnpj|(?:crm|cro|crp|oab|creci|crea|cau|crefito)[^\\p{L}\\d]{0,3}(?:\\p{L}{2}[^\\p{L}\\d]{0,3})?(?:n[ºo.]*\\s?)?\\d[\\d.]*|registro (?:profissional|n)|fundad\\p{L}*|desde (?:19|20)\\d\\d|^(?:eu )?sou (?!o |a )\\p{L}+|me chamo|meu nome|quem sou|nossa hist[óo]ria|sobre (?:mim|n[óo]s)|formad\\p{L}* (?:em|pela|por)|anos de (?:experi[êe]ncia|mercado|atua[çc][ãa]o)'),p.blocos);
  add(2,'autor','Quem está por trás',2,cred?'tem':'falta',cred,cred?'Dá para saber quem vende.':'Não achei quem é o responsável.',cred?'Uma foto real ajuda mais que o logotipo.':'Diga quem atende, com nome e experiência ou registro.',['“sou”, “desde”, registro profissional, CNPJ, “sobre mim”']);

  /* 4 oferta */
  const rPr=/(?<!\+\s?)(?:a partir de|por apenas|por|custa|come[çc]a em|de)?\s*(?:R\$|US\$)\s?\d[\d.,]*(?![\d.,]*\s?(?:mil|bi|tri|mi(?![a-z])|\+))/i, cr=/(?:a partir de|por apenas|custa|come[çc]a em|investimento[^.]{0,20})\s*(?:R\$|US\$)\s?\d[\d.,]*(?![\d.,]*\s?(?:mil|bi|tri|mi(?![a-z])|\+))/i, pr=trecho(p,cr)||trecho(p,rPr), bP=pos(cr)||pos(rPr), orc=trecho(p,re('or[çc]amento|sob consulta|consulte (?:os )?valores|(?:pe[çc]a|solicit\\p{L}*|receb\\p{L}*) (?:uma |sua )?proposta|avalia[çc][ãa]o gratuita'));
  add(3,'preco','Preço ou faixa',2,pr?'tem':orc?'parcial':'falta',pr||orc,pr?'A pessoa tem uma ideia de quanto vai gastar.':orc?'Há um caminho para saber o preço, mas nenhuma faixa.':'Não achei preço nem como descobrir.',pr?'Se variar, explique do que depende.':'Mostre um “a partir de” ou explique os passos até o valor.',['valor em R$ que não seja resultado']);
  const oP=bP?onde(bP):null;
  add(3,'ordem','Prova antes do preço',1,oP===null||o1===null?'na':o1<oP?'tem':'parcial',null,oP===null||o1===null?'Falta preço ou prova para comparar a ordem.':o1<oP?'A pessoa vê motivo para confiar antes de ver o valor.':'O preço aparece antes da primeira prova.',o1!==null&&oP!==null&&o1>=oP?'Coloque um número ou depoimento antes do preço.':'Mantenha essa ordem.',['compara a posição das duas coisas']);
  const pag=trecho(p,re('parcel\\p{L}*|\\d+\\s?x (?:sem juros|(?:de )?R\\$\\s?\\d+)|pix|no cart[ãa]o|cart[ãa]o de cr[ée]dito|boleto|(?:formas?|condi[çc][õo]es) de pagamento|pagamento (?:em|no|na|por|via|parcelado|mensal|anual|[úu]nico|[àa] vista)|pag(?:a|ue|os?) (?:em|no|na|por|\\d)|entrada de'));
  add(3,'pagamento','Como pagar',1,pag?'tem':'falta',pag,pag?'A forma de pagamento é citada.':'Não achei como a pessoa paga.',pag?'Se parcela, mostre o valor da parcela.':'Diga se aceita Pix, cartão, parcelamento ou entrada.',['pix, cartão, parcelas, entrada']);
  const gar=trecho(p,re('garantia|dinheiro de volta|reembolso (?:integral|total|garantido|em)|devolvemos|devolu[çc]\\p{L}*|sem compromisso|cancel\\p{L}* (?:quando|a qualquer)|teste gr[áa]tis|primeira (?:aula|consulta|conversa) gr[áa]tis|sem multa|sem fidelidade|gratuit\\p{L}*'));
  add(3,'risco','Risco menor para quem compra',2,gar?'tem':'falta',gar,gar?'Há algo que reduz o medo de errar.':'Não achei garantia, teste ou conversa sem compromisso.',gar?'Explique a condição em uma frase simples.':'Ofereça algo que você possa cumprir: garantia, teste, revisão ou conversa inicial.',['garantia, teste, cancelamento, sem compromisso']);
  const prz=trecho(p,/(?:em|at[ée])\s(?:at[ée]\s)?(?:\d+|uma?|dois|duas|tr[êe]s)\s?(?:a\s\d+\s)?(?:minutos?|horas?|dias?|semanas?|meses)(?:\s[úu]te(?:is|il))?|prazo (?:de|m[ée]dio)|no mesmo dia|entrega imediata/i,C.filter(b=>!/acumulad|[úu]ltimos|cancel|reembols|garantia|parcel|sem juros/i.test(b.t)));
  add(3,'prazo','Prazo',1,prz?'tem':'falta',prz,prz?'Há um prazo no texto.':'Não achei em quanto tempo a pessoa recebe ou é atendida.',prz?'Prometa só o prazo que consegue cumprir na semana ruim.':'Informe o prazo de entrega, de atendimento ou de resposta.',['“em 5 dias”, “até 24 horas”, “prazo de”']);
  const prs=[...new Set((p.texto.match(re(PRESSAO,'giu'))||[]).map(s=>s.toLowerCase()))];
  add(3,'pressao','Sem pressa artificial',1,!prs.length?'tem':prs.length===1?'parcial':'falta',prs.length?trecho(p,re(PRESSAO)):null,prs.length?`Achei: ${prs.slice(0,3).join(', ')}.`:'Não achei apelos de urgência sem explicação.',prs.length?'Se o limite é real, diga o motivo e a data. Se não é, tire.':'Se houver limite real, pode usar, com data e motivo.',['“últimas vagas”, “só hoje”, “corra”']);

  /* 5 dúvidas */
  const DUV=re('quanto|como|posso|preciso|funciona|garantia|prazo|pag\\p{L}*|devol\\p{L}*|e se|serve|atende\\p{L}*|quando|qual|quais|tem|vale|inclu\\p{L}*|onde|d[óo]i|faz\\p{L}*'), per=p.blocos.filter(b=>/^(h[2-6]|summary|dt)$/.test(b.tag)&&/\?\s*$/.test(b.t)&&DUV.test(b.t)), perT=!p.ehHtml?C.slice(1).filter(b=>/\?\s*$/.test(b.t)&&DUV.test(b.t)):[], pp=per.length?per:perT, faqP=pos(re('perguntas frequentes|d[úu]vidas (?:frequentes|comuns)|faq'));
  add(4,'perguntas','Perguntas respondidas',2,pp.length>=3?'tem':pp.length||faqP?'parcial':'falta',pp[0]?inteiro(pp[0].t):faqP?inteiro(faqP.t):null,pp.length?`${plural(pp.length,'pergunta de cliente','perguntas de cliente')} na página.`:'Não achei perguntas e respostas.',pp.length>=3?'Ordene pelo que mais ouve no WhatsApp.':'Liste as quatro dúvidas que mais ouve antes de fechar e responda cada uma.',['subtítulos em forma de pergunta']);
  if(T.duvidas){const te=T.duvidas.filter(d=>re(d[1]).test(p.texto)), fa=T.duvidas.filter(d=>!te.includes(d)),q=te.length/T.duvidas.length;
    add(4,'especificas',`Dúvidas típicas: ${T.nome.toLowerCase()}`,2,q>=.8?'tem':q>=.4?'parcial':'falta',null,`Citadas: ${te.map(d=>d[0]).join(', ')||'nenhuma'}.${fa.length?` Não achei: ${fa.map(d=>d[0]).join(', ')}.`:''}`,fa.length?`Comece por esta: ${fa[0][0]}.`:'As dúvidas mais comuns desse tipo de negócio são citadas.',T.duvidas.map(d=>d[0]))}
  else add(4,'especificas','Dúvidas típicas do negócio',2,'na',null,'Não identifiquei o tipo de negócio com segurança.','Escolha o tipo no campo acima e rode de novo.',[]);

  /* 6 chamada e contato */
  const tb=bons.length+fracos.length;
  add(5,'textobotao','Texto dos botões',2,!tb?'falta':!fracos.length?'tem':bons.length>=fracos.length?'parcial':'falta',fracos[0]?inteiro(fracos[0].t):bons[0]?inteiro(bons[0].t):null,!tb?'Não achei botões com ação.':fracos.length?`${plural(fracos.length,'botão não diz','botões não dizem')} o que acontece no clique.`:`${plural(bons.length,'botão ou link começa','botões ou links começam')} com uma ação clara.`,fracos.length?'Troque por verbo e ganho: “Ver os tratamentos”, “Quero meu orçamento”.':tb?'Complete com o ganho: “Pedir orçamento em 1 minuto”.':'Crie um botão com a ação principal.',['verbo de ação: bom','“saiba mais”, “enviar”, “clique aqui”: fraco']);
  const ter3=[0,1,2].filter(i=>pb.some(v=>v>=i/3&&v<(i+1)/3+(i===2?.01:0))).length;
  add(5,'repete','Convite repetido na página',2,ter3>=2?(ter3===3?'tem':'parcial'):bons.length?'parcial':'falta',null,bons.length?`O convite aparece em ${plural(ter3,'das três partes','das três partes')} da página.`:'Não achei convite à ação.',ter3===3?'Bom: quem decide em qualquer ponto tem onde clicar.':'Repita a mesma ação no começo, no meio e no fim.',['divide a página em três e procura a ação em cada parte']);
  const alvos=[...new Set(bons.map(x=>verbo(x.t).replace(/^pe[çc]a$/,'pedir').replace(/^fale$/,'falar').replace(/^agende$/,'agendar').replace(/^compre$/,'comprar')))].filter(Boolean);
  add(5,'foco','Uma ação principal',1,!bons.length?'na':alvos.length<=3?'tem':alvos.length<=5?'parcial':'falta',null,!bons.length?'Sem botões para comparar.':`${plural(alvos.length,'tipo de ação','tipos de ação')}: ${alvos.slice(0,6).join(', ')}.`,alvos.length>3?'Escolha a ação que mais traz venda e deixe as outras discretas.':'Poucas opções facilitam a decisão.',['até 3 verbos diferentes: tem']);
  const zap=$('a[href*="wa.me"],a[href*="whatsapp"],a[href^="tel:"],a[href^="mailto:"]',p.corpo), zt=trecho(p,/whats\s?app|\(\d{2}\)\s?\d{4,5}-?\d{4}|[\w.-]+@[\w-]+\.\w+/i,p.blocos);
  add(5,'contato','Contato direto',2,zap||zt?'tem':'falta',zt,zap||zt?'Há WhatsApp, telefone ou e-mail.':'Não achei WhatsApp, telefone ou e-mail.',zap||zt?'Deixe uma mensagem pronta no link do WhatsApp.':'Coloque pelo menos um canal visível.',['links de WhatsApp, telefone e e-mail']);
  const fs=$$('form',p.corpo).map(f=>$$('input:not([type=hidden]):not([type=submit]):not([type=button]),select,textarea',f).filter(c=>!/^_/.test(c.name||'')&&c.tabIndex!==-1&&!/display:\s*none/.test(c.getAttribute('style')||'')).length).filter(x=>x>1), cp=fs.length?Math.min(...fs):0;
  add(5,'formulario','Tamanho do formulário',1,!cp?'na':cp<=5?'tem':cp<=8?'parcial':'falta',null,cp?`O formulário mais curto pede ${plural(cp,'campo','campos')}.`:'Não achei formulário no código. Alguns são carregados por fora.',cp>5?'Peça só o necessário para responder: nome, contato e o problema.':'Cada campo a mais precisa justificar por que existe.',['até 5 campos: tem','de 6 a 8: parcial']);
  const dep=trecho(p,re('respond(?:o|emos|eremos)|retorn(?:o (?:em|por|o seu)|amos|aremos)|entr(?:o|amos|aremos) em contato|(?<!que )voc[êe] (?:recebe|vai receber|receber[áa])|enviamos|sem compromisso|no hor[áa]rio'));
  add(5,'depois','O que acontece depois do clique',1,dep?'tem':'falta',dep,dep?'A pessoa sabe o que esperar.':'Não achei o que acontece depois do contato.',dep?'Um prazo de resposta deixa isso ainda mais claro.':'Escreva perto do botão: “Respondo em até um dia útil”.',['“respondo em”, “você recebe”, “em até”']);

  /* 7 leitura */
  const v=(p.texto.match(re(S.voce,'giu'))||[]).length, e=(p.texto.match(re('n[óo]s|nosso?s?|nossas?|eu|meus?|minhas?|somos|temos|contamos|oferecemos','giu'))||[]).length;
  add(6,'voce','Fala com o cliente',2,p.n<40?'na':v>=e&&v>0?'tem':v>0?'parcial':'falta',null,`“Você, seu, sua”: ${plural(v,'vez','vezes')}. “Eu, nós, nosso”: ${plural(e,'vez','vezes')}.`,v>=e&&v>0?'Bom equilíbrio.':'Pegue cada frase sobre a empresa e reescreva pelo que ela muda para o cliente.',['conta as duas famílias de palavras']);
  const ps=C.filter(b=>/^(p|li|blockquote|dd|div|span)$/.test(b.tag)), fr=ps.flatMap(b=>b.t.split(/[.!?:]+\s/)).map(s=>[palavras(s).length,s]).filter(x=>x[0]>3), med=fr.length?Math.round(fr.reduce((a,b)=>a+b[0],0)/fr.length):0, lon=fr.filter(x=>x[0]>30).sort((a,b)=>b[0]-a[0]);
  add(6,'frases','Tamanho das frases',1,fr.length<4?'na':med<=18&&lon.length<=fr.length*.1?'tem':med<=24?'parcial':'falta',lon[0]?inteiro(lon[0][1]):null,fr.length<4?'Há poucas frases para medir.':`Média de ${med} palavras. ${plural(lon.length,'frase passa','frases passam')} de 30.`,lon.length?'Corte a frase destacada em duas.':'Está fácil de ler.',['média de até 18 palavras: tem']);
  const pl=ps.filter(b=>palavras(b.t).length>60);
  add(6,'paragrafos','Parágrafos curtos',1,!ps.length?'na':!pl.length?'tem':pl.length<=2?'parcial':'falta',pl[0]?inteiro(pl[0].t):null,pl.length?`${plural(pl.length,'parágrafo passa','parágrafos passam')} de 60 palavras.`:'Nenhum parágrafo pesado.',pl.length?'No celular, isso vira um bloco. Quebre em dois.':'Continue assim.',['até 60 palavras por parágrafo']);
  const hs=C.filter(b=>/^h[23]$/.test(b.tag)), gen=hs.filter(b=>palavras(b.t).length<=2);
  add(6,'subtitulos','Subtítulos que contam a história',1,!hs.length?(p.ehHtml&&p.n>200?'falta':'na'):gen.length<=hs.length*.4?'tem':'parcial',gen[0]?inteiro(gen[0].t):null,!hs.length?'Não achei subtítulos.':`${gen.length} de ${hs.length} subtítulos têm só uma ou duas palavras.`,gen.length>hs.length*.4?'Troque rótulos como “Serviços” por uma frase que já diga o ganho.':hs.length?'Quem só passa o olho entende a página.':'Divida o texto com subtítulos.',['subtítulo com 3 palavras ou mais']);
  const ex=(p.texto.match(/!/g)||[]).length, cx=C.filter(b=>palavras(b.t).length>=4&&b.t===b.t.toUpperCase()&&/\p{L}{3}/u.test(b.t));
  add(6,'grito','Tom sem gritar',1,ex<=3&&!cx.length?'tem':ex<=8&&cx.length<=2?'parcial':'falta',cx[0]?inteiro(cx[0].t):null,`${plural(ex,'exclamação','exclamações')} e ${plural(cx.length,'frase em maiúsculas','frases em maiúsculas')}.`,ex>3||cx.length?'Tire a exclamação e deixe a frase se sustentar.':'Tom equilibrado.',['até 3 exclamações e nenhuma frase toda em maiúsculas']);
  const imgs=$$('img,picture,video',p.corpo).length;
  add(6,'imagem','Imagem ou vídeo',1,!p.ehHtml?'na':imgs?'tem':'parcial',null,!p.ehHtml?'Só dá para ver isso com o código da página.':imgs?`${plural(imgs,'imagem ou vídeo','imagens ou vídeos')} no código.`:'Não achei imagem no código. Ela pode estar no fundo da página.',imgs?'Foto real do produto, do lugar ou da pessoa costuma dizer mais que banco de imagem.':'Mostre o produto, o lugar ou quem atende.',['conta imagens e vídeos']);
  return Object.assign(out,{tipo,T,grupos:G});
}

function seo(p){
  const d=p.doc,r=[]; const add=(nome,st,valor,como)=>r.push({nome,st,valor,como});
  const meta=n=>limpa($(`meta[name="${n}" i],meta[property="${n}" i]`,d)?.content);
  const t=limpa($('head title',d)?.textContent), ds=meta('description');
  add('Título da página',!t?'falta':t.length>=25&&t.length<=65?'tem':'parcial',t?`${t.length} caracteres: ${t}`:'Não encontrado',!t?'Crie um título com o termo principal e o seu nome.':t.length>65?'Passe de 65 e o Google costuma cortar. Leve o termo principal para o começo.':t.length<25?'Curto demais. Diga o que é e para quem.':'Tamanho bom.');
  add('Descrição',!ds?'falta':ds.length>=70&&ds.length<=165?'tem':'parcial',ds?`${ds.length} caracteres: ${corta(ds,170)}`:'Não encontrada',!ds?'Escreva de 70 a 165 caracteres com um motivo para clicar.':ds.length>165?'Longa: o fim deve ser cortado.':ds.length<70?'Curta: sobra espaço para um motivo de clique.':'Tamanho bom.');
  const rob=[meta('robots'),meta('googlebot'),p.info.robots].filter(Boolean).join(' | '),no=/noindex|\bnone\b/i.test(rob); add('Pode aparecer no Google',no?'falta':'tem',no?`Bloqueada: ${rob}`:rob||'Sem bloqueio na página',no?'Retire o noindex se quiser que ela apareça.':'Nada na página impede a indexação.');
  const h=$$('h1',d.body); add('Título principal (H1)',h.length===1?'tem':h.length?'parcial':'falta',h.length?`${plural(h.length,'encontrado','encontrados')}: ${corta(h[0].textContent,110)}`:'Nenhum',h.length===1?'Um só, fácil de identificar.':h.length?'O Google aceita mais de um, mas um principal deixa o assunto mais claro.':'Marque o título principal como H1.');
  const hs=$$('h1,h2,h3,h4,h5,h6',d.body).map(e=>+e.tagName[1]), salto=hs.findIndex((n,i)=>i&&n-hs[i-1]>1);
  add('Ordem dos subtítulos',!hs.length?'falta':salto>0?'parcial':'tem',hs.length?`${plural(hs.filter(n=>n===2).length,'H2','H2')} e ${plural(hs.filter(n=>n===3).length,'H3','H3')}`:'Nenhum subtítulo',salto>0?`Há um salto de H${hs[salto-1]} para H${hs[salto]}. Pesa pouco no Google, mas atrapalha quem usa leitor de tela.`:hs.length?'Sequência sem saltos.':'Divida o texto com subtítulos.');
  const im=$$('img',d.body), sem=im.filter(i=>!i.hasAttribute('alt')); add('Texto das imagens',!im.length?'parcial':sem.length?(sem.length>im.length/2?'falta':'parcial'):'tem',im.length?`${im.length-sem.length} de ${im.length} têm alternativa em texto`:'Sem imagens no código',sem.length?'Descreva cada imagem em uma frase no atributo alt.':im.length?'Todas têm o atributo.':'Uma imagem real ajuda a página e a busca por imagens.');
  const c=$('link[rel=canonical]',d)?.getAttribute('href'); add('Endereço oficial (canonical)',c?'tem':'parcial',c||'Não encontrado',c?'A página informa qual é a versão principal.':'Não é obrigatório, mas indicar o endereço principal evita que cópias da página disputem entre si.');
  const lg=d.documentElement.lang; add('Idioma',lg?'tem':'parcial',lg||'Não informado',lg?'Idioma declarado.':'O Google descobre o idioma pelo texto. Declarar lang="pt-BR" ajuda navegadores e leitores de tela.');
  add('Preparada para celular',meta('viewport')?'tem':'falta',meta('viewport')?'Configuração encontrada':'Não encontrada',meta('viewport')?'A página informa que se adapta à tela.':'Sem isso, o celular mostra a página em miniatura.');
  const og=meta('og:image'); add('Imagem ao compartilhar',og?'tem':'falta',og?'Definida':'Não encontrada',og?'O link abre com imagem no WhatsApp e no LinkedIn.':'Sem ela, o link vai seco para o WhatsApp.');
  const tipos=$$('script[type="application/ld+json"]',d).flatMap(s=>[...s.textContent.matchAll(/"@type"\s*:\s*"([^"]+)"/g)].map(m=>m[1])); add('Dados estruturados',tipos.length?'tem':'parcial',tipos.length?[...new Set(tipos)].slice(0,5).join(', '):'Nenhum',tipos.length?'Ajudam buscadores e IAs a entender quem é e o que é.':'Marque a página com o tipo certo: serviço, artigo ou produto.');
  add('Conteúdo',p.n>=600?'tem':'parcial',`${p.n.toLocaleString('pt-BR')} palavras visíveis`,p.n>=600?'Há texto suficiente para o tema ser entendido.':'Não existe número mágico, mas com pouco texto fica difícil responder à busca.');
  const chave=palavras(t.toLowerCase()).filter(w=>w.length>4), txh=limpa(h[0]?.textContent).toLowerCase(), com=chave.filter(w=>txh.includes(w.slice(0,6)));
  add('Título e H1 falam da mesma coisa',!t||!h.length?'na':com.length>=2||(com.length&&chave.length<=2)?'tem':com.length?'parcial':'falta',com.length?`Em comum: ${com.slice(0,4).join(', ')}`:'Nenhum termo em comum',com.length>=2?'O assunto está coerente.':'Use o termo principal nos dois lugares.');
  const ini=p.conteudo.filter(b=>!/^h/.test(b.tag)).slice(0,6).map(b=>b.t.toLowerCase()).join(' '), noi=chave.filter(w=>ini.includes(w.slice(0,6)));
  add('Termo principal logo no começo',!chave.length?'na':noi.length?'tem':'falta',noi.length?`Aparece: ${noi.slice(0,4).join(', ')}`:'Os termos do título não aparecem nos primeiros trechos',noi.length?'Quem chega da busca confirma que está no lugar certo.':'Cite o tema do título já no primeiro parágrafo.');
  const as=$$('a[href]',d.body), base=(()=>{for(const x of [p.info.url,c])try{return new URL(x)}catch{}return new URL('https://pagina.invalid/')})(), casa=x=>x.host.replace(/^www\./,''), interno=as.filter(a=>{const x=a.getAttribute('href').trim();if(!x||x[0]==='#')return false;try{const u=new URL(x,base);return /^https?:$/.test(u.protocol)&&casa(u)===casa(base)&&(u.pathname!==base.pathname||u.search!==base.search)}catch{return false}});
  add('Links para outras páginas suas',interno.length>=3?'tem':interno.length?'parcial':'falta',plural(interno.length,'link interno','links internos'),interno.length>=3?'O Google consegue descobrir outras páginas daqui.':'Aponte para serviços e artigos ligados ao tema.');
  const vag=as.filter(a=>/^(clique aqui|aqui|saiba mais|leia mais|ver mais|link)$/i.test(limpa(a.textContent)));
  add('Texto dos links',!as.length?'na':!vag.length?'tem':vag.length<=2?'parcial':'falta',vag.length?`${plural(vag.length,'link genérico','links genéricos')}, como “${limpa(vag[0].textContent)}”`:'Nenhum link genérico',vag.length?'Troque pelo assunto da página de destino.':'Os links dizem para onde levam.');
  const inse=$$('img[src^="http:"],script[src^="http:"],link[href^="http:"][rel=stylesheet],iframe[src^="http:"]',d).length;
  add('Arquivos seguros (https)',inse?'falta':'tem',inse?`${plural(inse,'arquivo carrega','arquivos carregam')} sem segurança`:'Nenhum arquivo inseguro',inse?'Troque http por https nesses endereços.':'Nada a corrigir.');
  if(p.info.url){const s=/^https:/.test(p.info.url);add('Conexão segura (https)',s?'tem':'falta',p.info.url,s?'O endereço final abre com https.':'Instale um certificado e leve o endereço http para o https.')}
  const dim=im.filter(i=>(i.getAttribute('width')&&i.getAttribute('height'))||/aspect-ratio|height/.test(i.getAttribute('style')||''));
  add('Medida das imagens no código',!im.length?'na':dim.length>=im.length*.8?'tem':dim.length?'parcial':'falta',im.length?`${dim.length} de ${im.length} informam largura e altura`:'Sem imagens',dim.length>=im.length*.8?'A página não pula enquanto carrega.':'Informe largura e altura, ou confira se o CSS já reserva o espaço.');
  const ogt=meta('og:title'),ogd=meta('og:description'); add('Título e texto ao compartilhar',ogt&&ogd?'tem':ogt||ogd?'parcial':'falta',ogt?corta(ogt,90):'Não encontrado',ogt&&ogd?'O link abre com título e descrição próprios.':'Defina og:title e og:description.');
  add('Ícone do site',$('link[rel~=icon]',d)?'tem':'parcial',$('link[rel~=icon]',d)?'Definido':'Não aparece no código',$('link[rel~=icon]',d)?'Aparece na aba e nos resultados.':'Se existir favicon.ico na raiz, tudo bem. Se não, crie um.');
  add('Subtítulos para o tamanho do texto',p.n<300?'na':hs.filter(n=>n===2).length>=Math.floor(p.n/500)?'tem':'parcial',`${plural(hs.filter(n=>n===2).length,'H2','H2')} para ${p.n.toLocaleString('pt-BR')} palavras`,p.n<300?'O texto é curto demais para isso importar.':'Conte pelo menos um H2 a cada 500 palavras.');
  const art=tipos.some(x=>/Article|BlogPosting/.test(x)); add('Autor e data (artigos)',!art?'na':/"datePublished"/.test(p.doc.documentElement.innerHTML)&&/"author"/.test(p.doc.documentElement.innerHTML)?'tem':'parcial',art?'Página marcada como artigo':'A página não é um artigo',art?'Autor e data ajudam o leitor e o Google a confiar.':'Só vale para blog e notícia.');
  return {itens:r,titulo:t,desc:ds,url:c};
}

const NOME={tem:'Tem',parcial:'Parcial',falta:'Falta',na:'Fora da conta'};
const COLAR='Abra a página no computador, aperte Ctrl+U, depois Ctrl+A e Ctrl+C, e cole o código no campo de baixo.';
const ERROS={endereco:'<b>Esse endereço não pode ser aberto.</b> Confira o link. Ele precisa ser de uma página pública, como www.seusite.com.br.',nao_existe:'<b>Não encontrei esse site.</b> Confira se o endereço está certo.',nao_achou:'<b>O site respondeu que essa página não existe.</b> Confira o link.',nao_html:'<b>Esse link abre um arquivo, não uma página.</b>',bloqueou:'<b>O site não deixou a ferramenta ler a página.</b> '+COLAR,demorou:'<b>O site demorou demais para responder.</b> Tente de novo. Se continuar, cole o código da página.',grande:'<b>A página é grande demais para a leitura por link.</b> '+COLAR,certificado:'<b>O certificado de segurança desse site está com problema.</b> Seus visitantes também podem ver um aviso ao entrar.',muitas:'<b>Foram muitas análises seguidas.</b> Espere alguns minutos e tente de novo.',voltas:'<b>O link fica redirecionando sem chegar a uma página.</b>'};
const aviso=h=>`<div class="erro">${h}</div>`;
function completa(u){u=u.trim();return u&&!/^[a-z][a-z\d+.-]*:/i.test(u)?'https://'+u:u}
async function fonte(url,txt){
 if(txt.trim())return{src:txt,url:url.trim(),info:{}};
 let r,d;try{r=await fetch('/api/ler?url='+encodeURIComponent(completa(url)));d=await r.json()}catch{throw '<b>Não consegui abrir a página agora.</b> '+COLAR}
 if(!r.ok)throw ERROS[d.erro]||'<b>Não consegui abrir a página agora.</b> '+COLAR;
 return{src:d.html,url:d.url,info:{url:d.url,robots:d.robots}}}
const uso=n=>{try{gtag('event','ferramenta_uso',{ferramenta:n})}catch{}try{clarity('event','ferramenta_'+n)}catch{}};
async function espera(b,f){if(b.disabled)return;const t=b.textContent;b.disabled=true;b.textContent='Lendo a página…';try{await f()}finally{b.disabled=false;b.textContent=t}}
function convite(t,p,msg){return `<div class="convite"><div><h2>${t}</h2><p>${p}</p></div><a class="btn" data-cta="ferramenta" target="_blank" rel="noopener" href="https://wa.me/5521974515911?text=${encodeURIComponent(msg)}">Falar com o Pedro</a></div>`}
const cit=t=>t?`<p class="cit">${esc(t.antes)}<mark>${esc(t.achado)}</mark>${esc(t.depois)}</p>`:'';
const ordem={falta:0,parcial:1,tem:2,na:3},rolar=o=>o.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
const peso=(a,b)=>(b.peso*(b.st==='falta'?2:1))-(a.peso*(a.st==='falta'?2:1));
$$('[data-entrada]').forEach(d=>{const i=d.dataset.entrada,seoT=i==='q',b=$('.btn',d),url=$('input',d),txt=$('textarea',d),m=$('.msg',d),o=$(seoT?'#s-seo':'#s-pagina');
 const roda=()=>espera(b,async()=>{m.innerHTML='';
  const erra=h=>{m.innerHTML=aviso(h);o.innerHTML=''};
  if(!url.value.trim()&&!txt.value.trim())return erra('Cole um link, ou o código da página.');
  let f;try{f=await fonte(url.value,txt.value)}catch(e){erra(typeof e==='string'?e:ERROS.endereco);const c=$('details',d);if(c)c.open=true;return}
  const p=ler(f.src,f.info);
  if(seoT&&!p.ehHtml)return erra('Isto é só texto. A auditoria de SEO precisa do código da página (Ctrl+U).');
  if(!seoT&&p.n<20)return erra('<b>Quase não há texto visível no código.</b> Alguns sites montam a página só dentro do navegador. Nesse caso, selecione o texto na própria página e cole.');
  (seoT?mostraSeo:mostraPagina)(p,f,o);uso(seoT?'seo':'pagina');rolar(o)});
 $('form',d).onsubmit=e=>{e.preventDefault();roda()};
 $('.ex button',d).onclick=()=>{url.value='https://portfolio-pedro-lima.vercel.app/';txt.value='';roda()}});
const item=(x,rot)=>`<article class="item"><span class="st ${x.st}">${rot||NOME[x.st]}</span><div><h3>${x.nome}</h3>${cit(x.tr)}<p>${esc(x.porque)}</p>${x.st==='na'?'':`<p class="como">${esc(x.como)}</p>`}${x.sinais.length?`<details class="sinal"><summary>Como a regra decidiu</summary><ul>${x.sinais.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></details>`:''}</div></article>`;
function mostraPagina(p,f,o,forca){const r=vender(p,forca),val=r.filter(x=>x.st!=='na'),t=val.filter(x=>x.st==='tem').length,pior=val.filter(x=>x.st!=='tem').sort(peso);
 o.innerHTML=`<div class="placar"><div class="n">${t}<small> de ${val.length}</small></div><div><h2>pontos encontrados na página</h2><p>${r.length-val.length?`${plural(r.length-val.length,'ponto ficou','pontos ficaram')} fora da conta porque não dava para avaliar.`:'Todos os pontos puderam ser avaliados.'}</p></div></div>
 <div class="tipo"><label for="t-tipo">Li como uma página de</label><select id="t-tipo">${Object.entries(TIPOS).map(([k,v])=>`<option value="${k}"${k===r.tipo?' selected':''}>${v.nome}</option>`).join('')}</select><span>Está errado? Troque e a análise se ajusta.</span></div>
 ${r.T.aviso?`<p class="cuidado">${r.T.aviso}</p>`:''}
 ${pior.length?`<h2>Por onde eu começaria</h2><ol class="tres">${pior.slice(0,3).map(x=>`<li><div><b>${x.nome}</b><span>${esc(x.como)}</span></div></li>`).join('')}</ol>`:''}
 ${r.grupos.map((g,i)=>{const it=r.filter(x=>x.g===i),v=it.filter(x=>x.st!=='na'),ok=it.filter(x=>x.st==='tem'),mal=it.filter(x=>x.st==='falta'||x.st==='parcial').sort((a,b)=>ordem[a.st]-ordem[b.st]),na=it.filter(x=>x.st==='na');
  return `<div class="gr"><h2>${g}<small>${ok.length} de ${v.length}</small></h2><div class="lista">${mal.map(x=>item(x)).join('')||'<article class="item"><span class="st tem">Tem</span><div><h3>Nada a corrigir aqui</h3></div></article>'}</div>${ok.length?`<details class="ok"><summary>Ver ${plural(ok.length,'ponto que já está','pontos que já estão')} na página</summary><div class="lista">${ok.map(x=>item(x)).join('')}</div></details>`:''}${na.length?`<details class="ok"><summary>Ver ${plural(na.length,'ponto','pontos')} fora da conta</summary><div class="lista">${na.map(x=>item(x)).join('')}</div></details>`:''}</div>`}).join('')}
 ${convite('Quer que eu leia com você?','A ferramenta confere o que está na página. Se o argumento convence, só dá para saber lendo com calma. Me mande o link.',`Oi, Pedro! Analisei minha página na sua ferramenta: ${t} de ${val.length} pontos.${f.info.url?' O link é: '+f.info.url:''}`)}
 <p class="limite">O número conta elementos encontrados por regras fixas. Ele não prevê conversão e não lê texto dentro de imagens.</p>`;
 $('#t-tipo').onchange=e=>{mostraPagina(p,f,o,e.target.value);$('#t-tipo').focus()}}
function mostraSeo(p,f,o){const s=seo(p),v=s.itens.filter(x=>x.st!=='na'),t=v.filter(x=>x.st==='tem').length;
 o.innerHTML=`<div class="placar"><div class="n">${t}<small> de ${v.length}</small></div><div><h2>Como a página se apresenta</h2><p>Abaixo, uma simulação do resultado de busca com o título e a descrição que estão no código. O Google pode trocar os dois.</p></div></div>
 <div class="google"><div class="u">${esc(s.url||f.url||'endereço não informado')}</div><div class="t">${esc(corta(s.titulo||'Página sem título',62))}</div><div class="d">${esc(corta(s.desc||'Sem descrição: o Google vai escolher um trecho qualquer do texto.',158))}</div></div>
 <div class="lista">${[...v].sort((a,b)=>ordem[a.st]-ordem[b.st]).map(x=>`<article class="item"><span class="st ${x.st}">${NOME[x.st]}</span><div><h3>${x.nome}</h3><p class="val">${esc(x.valor)}</p><p class="como">${esc(x.como)}</p></div></article>`).join('')}</div>
 ${convite('Quer conteúdo que apareça na busca?','Eu escrevo páginas e artigos pensando em quem procura e em quem decide a compra.','Oi, Pedro! Usei sua auditoria de SEO e quero conversar sobre a minha página.')}
 <p class="limite">A auditoria lê uma página por vez, do jeito que o código chega. Posição no Google, volume de busca, velocidade e backlinks não entram porque exigem dados de fora.</p>`}
async function comparar(){const e=$('#c-erro'),o=$('#s-comparar'),v=k=>[$(`#${k}-url`).value,$(`#${k}-txt`).value];e.innerHTML='';
 if([v('a'),v('b')].some(x=>!x[0].trim()&&!x[1].trim())){e.innerHTML=aviso('Preencha as duas páginas, com o link ou com o código.');o.innerHTML='';return}
 const [a,b]=await Promise.all(['a','b'].map(k=>fonte(...v(k)).catch(h=>{e.innerHTML+=aviso(`${k==='a'?'Sua página':'Página do concorrente'}: ${typeof h==='string'?h:ERROS.endereco}`);return null})));
 if(!a||!b){o.innerHTML='';return}
 const pa=ler(a.src,a.info),pb=ler(b.src,b.info);
 const vz=[pa.n<20&&'na sua página',pb.n<20&&'na página do concorrente'].filter(Boolean);if(vz.length){e.innerHTML=aviso(`<b>Quase não há texto visível ${vz.join(' e ')}.</b> Selecione o texto na própria página e cole no campo.`);o.innerHTML='';return}
 const ra=vender(pa),rb=vender(pb),ambos=(x,i)=>x.st!=='na'&&rb[i].st!=='na',so=ra.filter((x,i)=>ambos(x,i)&&ordem[rb[i].st]>ordem[x.st]).sort((a,b)=>b.peso-a.peso),meu=ra.filter((x,i)=>ambos(x,i)&&ordem[rb[i].st]<ordem[x.st]).sort((a,b)=>b.peso-a.peso),li=l=>l.slice(0,3).map(n).join(', ')+(l.length>3?` e mais ${l.length-3}`:'');const n=x=>x.nome.toLowerCase();
 o.innerHTML=`<p class="sent">${so.length?`O concorrente está na frente em ${plural(so.length,'ponto','pontos')}: ${li(so)}.`:'O concorrente não está na frente em nenhum ponto.'}${meu.length?` Você está na frente em ${plural(meu.length,'ponto','pontos')}: ${li(meu)}.`:''}</p>
 ${so.length?`<h2>O que ele mostra e você não</h2><div class="lista">${so.slice(0,8).map(x=>{const y=rb.find(z=>z.id===x.id);return `<article class="item"><span class="st ${y.st}">Ele: ${NOME[y.st].toLowerCase()}</span><div><h3>${x.nome}</h3>${cit(y.tr)}<p class="como">${esc(x.como)}</p></div></article>`}).join('')}</div>`:''}
 <h2 style="margin-top:46px">Ponto a ponto</h2><div class="tabela"><table><thead><tr><th>Ponto</th><th>Você</th><th>Concorrente</th></tr></thead><tbody>${ra.map((x,i)=>[x,rb[i]]).sort((a,b)=>(a[0].st===a[1].st)-(b[0].st===b[1].st)).map(([x,y])=>`<tr><th scope="row">${x.nome.replace(/:.*/,'')}</th><td><span class="st ${x.st}">${x.st==='na'?'—':NOME[x.st]}</span></td><td><span class="st ${y.st}">${y.st==='na'?'—':NOME[y.st]}</span></td></tr>`).join('')}<tr><th scope="row">Palavras visíveis</th><td>${pa.n.toLocaleString('pt-BR')}</td><td>${pb.n.toLocaleString('pt-BR')}</td></tr></tbody></table></div>
 ${convite('Quer se diferenciar em vez de copiar?','Ter os mesmos elementos só empata o jogo. Posicionamento é escolher o que só você pode dizer.','Oi, Pedro! Comparei minha página com a de um concorrente na sua ferramenta e quero conversar.')}`;rolar(o)}
if($('#c-ir'))$('#c-ir').onclick=e=>espera(e.currentTarget,async()=>{await comparar();if($('#s-comparar').innerHTML)uso('comparar')});
const CAMPOS=[['verba','Verba de anúncios (R$)','Por mês'],['cpc','Custo por clique (R$)','Está no gerenciador de anúncios'],['conv','Visitas que viram contato (%)','Se a venda é direta na página, use a taxa de compra'],['fecha','Contatos que viram venda (%)','Venda direta na página: use 100'],['ticket','Valor médio da venda (R$)','Quanto cada cliente paga'],['margem','Margem antes do anúncio (%)','O que sobra depois de produto, taxas e entrega']];
const num=s=>{s=s.replace(/[^\d.,]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return parseFloat(s)};
const R$=v=>(v<0?'−':'')+'R$ '+Math.abs(v).toLocaleString('pt-BR',{maximumFractionDigits:Math.abs(v)<100?2:0});const N=(v,c=1)=>v.toLocaleString('pt-BR',{maximumFractionDigits:c});
function conta(x){const cl=x.verba/x.cpc,ct=cl*x.conv/100,vd=ct*x.fecha/100,rc=vd*x.ticket;return{cl,ct,vd,rc,roas:rc/x.verba,eq:100/x.margem,lucro:rc*x.margem/100-x.verba,cpa:x.verba/vd,max:x.ticket*x.margem/100}}
function funil(){const x={};let vazio=false;for(const[k]of CAMPOS){const v=$('#f-'+k).value;if(!v.trim())vazio=true;x[k]=num(v)}const o=$('#s-funil');
 if(vazio){o.innerHTML='<div class="vazio">Preencha os seis campos com os seus números. O resultado aparece aqui.</div>';return}
 if(Object.values(x).some(v=>!(v>0))||x.conv>100||x.fecha>100||x.margem>100){o.innerHTML='<div class="erro">Preencha todos os campos com números maiores que zero. Porcentagens vão até 100.</div>';return}
 const c=conta(x),d=conta({...x,conv:Math.min(100,x.conv*1.2)}),w=v=>Math.max(.6,Math.sqrt(v/c.cl)*78);const precisa=x.conv*c.eq/c.roas;
 o.innerHTML=`<div class="nums"><div><b>${R$(c.lucro)}</b><span>${c.lucro>=0?'sobra':'prejuízo'} no mês</span></div><div><b>${N(c.roas,2)}</b><span>ROAS estimado</span></div><div><b>${N(c.eq,2)}</b><span>ROAS para empatar</span></div><div><b>${R$(c.cpa)}</b><span>custo por venda (limite: ${R$(c.max)})</span></div></div>
 <div class="funil">${[['Cliques',c.cl],['Contatos',c.ct],['Vendas',c.vd]].map(([n,v])=>`<div class="barra"><span>${n}</span><div><div class="f" style="width:${w(v)}%"></div><b>${N(v,v<20?1:0)}</b></div></div>`).join('')}</div>
 <p class="sent">${c.lucro<0?(precisa<=100?`Com esses números, a página precisaria converter ${N(precisa,1)}% das visitas, e não ${N(x.conv,1)}%, para o anúncio se pagar.`:'Com esses números, só melhorar a página não resolve. Reveja o custo do clique, a margem ou o valor da venda.'):`Se a página convertesse ${N(Math.min(100,x.conv*1.2),1)}% em vez de ${N(x.conv,1)}%, sobrariam ${R$(d.lucro-c.lucro)} a mais por mês com a mesma verba.`}</p>
 ${convite('O gargalo está na página ou no anúncio?','Me mostre seus números e eu digo por onde começaria.',`Oi, Pedro! Usei sua calculadora: ROAS de ${N(c.roas,2)} e preciso de ${N(c.eq,2)} para empatar. Podemos conversar?`)}
 <p class="limite">A conta usa só os números que você digitou e considera que eles se mantêm. A largura das barras é aproximada para caber na tela.</p>`}
if($('#campos')){$('#campos').oninput=funil;$('#campos').onchange=()=>{if($('#s-funil .nums'))uso('calculadora')};funil()}
})();
