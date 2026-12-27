# Prepara a foto de um artigo. Uso, dentro de _blog: python3 foto.py ARQUIVO_GRANDE nome-curto
# A foto de entrada precisa ter pelo menos 2200 px de largura util (sem ampliar foto pequena).
# Cria em ../blog: nome.webp (1200x860), nome-2200.webp (2200x1577, telas de alta definicao)
# e nome.jpg (1200x860, so para a previa do link no WhatsApp, LinkedIn e Facebook).
import sys,os
from PIL import Image,ImageOps
G=(2200,1577); P=(1200,860)
def salvar(im,f,fmt,q,limite,piso):
    while True:
        im.save(f,fmt,quality=q,**({'method':6} if fmt=='WEBP' else {'optimize':True,'progressive':True}))
        if os.path.getsize(f)<=limite or q<=piso: return q
        q-=2
def preparar(im,nome,out='../blog',minimo=2200):
    im=im.convert('RGB'); L=min(im.width,im.height*P[0]/P[1])
    if L<minimo: raise SystemExit(f'{nome}: so {L:.0f} px de largura util. Procure o original maior (minimo {minimo}).')
    g=ImageOps.fit(im,G,Image.LANCZOS); p=ImageOps.fit(im,P,Image.LANCZOS); b=f'{out}/{nome}'
    r=(salvar(g,b+'-2200.webp','WEBP',90,650_000,82),salvar(p,b+'.webp','WEBP',92,320_000,86),salvar(p,b+'.jpg','JPEG',90,320_000,80))
    print(nome,'qualidade',r,[os.path.getsize(b+x)//1024 for x in ('-2200.webp','.webp','.jpg')],'KB')
if __name__=='__main__': preparar(Image.open(sys.argv[1]),sys.argv[2])
