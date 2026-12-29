#!/usr/bin/env python3
"""Monta a versão leve do site para publicar (Cloudflare Pages / Netlify), sem perder nada.

Uso: python3 empacotar.py <pasta com o site completo> <pasta de saída> <arquivo.zip> [caminho do esbuild]

- A pasta completa traz também as fotos e os vídeos que não ficam no git; o que está no projeto vale por cima.
- Só entra no pacote o que o site usa (arquivo citado no HTML, no CSS ou no JS).
- JPG e PNG: compressão SEM PERDA; só troca se cada pixel ficar idêntico. Vídeos: byte a byte iguais.
- CSS e JS: sem comentários e sem espaços à toa (o código legível continua no projeto).
- HTML: saem só os comentários.
Precisa de: pip install pillow numpy mozjpeg-lossless-optimization pyoxipng
"""
import io, os, re, shutil, subprocess, sys, zipfile
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PASTAS = ('index.html', 'css', 'js', 'img', 'video', 'guia')
SEMPRE = {'index.html', 'guia/LICENCA-icones-lucide.txt'}


def lista(base):
    r = {}
    for it in PASTAS:
        a = os.path.join(base, it)
        for p in ([a] if os.path.isfile(a) else [os.path.join(d, f) for d, _, fs in os.walk(a) for f in fs]):
            if os.path.basename(p) != '.DS_Store':
                r[os.path.relpath(p, base).replace(os.sep, '/')] = p
    return r


def pixels(b, modo):
    return np.asarray(Image.open(io.BytesIO(b)).convert(modo))


def imagem(x):
    k, p, saida = x
    b = open(p, 'rb').read()
    novo = b
    if k.endswith('.jpg'):
        import mozjpeg_lossless_optimization as m
        i = Image.open(io.BytesIO(b))
        especial = i.info.get('icc_profile') or i.getexif().get(274, 1) != 1
        c = m.optimize(b, copy=m.COPY_MARKERS.ALL if especial else m.COPY_MARKERS.NONE)
        if len(c) < len(b) and np.array_equal(pixels(b, 'RGB'), pixels(c, 'RGB')):
            novo = c
    elif k.endswith('.png'):
        import oxipng
        c = oxipng.optimize_from_memory(b, level=6, strip=oxipng.StripChunks.safe())
        if len(c) < len(b) and np.array_equal(pixels(b, 'RGBA'), pixels(c, 'RGBA')):
            novo = c
    open(saida, 'wb').write(novo)
    return k, len(b), len(novo)


def main():
    completo, destino, zipe = sys.argv[1:4]
    esbuild = sys.argv[4] if len(sys.argv) > 4 else 'esbuild'
    if os.path.exists(destino) and os.listdir(destino):
        sys.exit('A pasta de saída precisa ser nova ou estar vazia: ' + destino)
    arq = lista(completo)
    arq.update(lista(AQUI))
    sem = lambda t: re.sub(r'<!--.*?-->', '', t, flags=re.S)
    html = open(arq['index.html'], encoding='utf8').read()
    texto = sem(html) + ''.join(open(p, encoding='utf8').read() for k, p in arq.items() if k.endswith(('.css', '.js')))
    usa = {k: p for k, p in arq.items() if k in SEMPRE or k in texto or '../' + k in texto or (k.startswith('css/') and k[4:] in texto)}
    fora = sorted(set(arq) - set(usa))
    ims = []
    for k, p in usa.items():
        s = os.path.join(destino, k)
        os.makedirs(os.path.dirname(s) or destino, exist_ok=True)
        if k == 'index.html':
            open(s, 'w', encoding='utf8').write(sem(html))
        elif k.endswith(('.css', '.js')):
            subprocess.run([esbuild, p, '--minify', '--charset=utf8', '--legal-comments=inline', '--log-level=error', '--target=safari14,chrome90,firefox90', '--outfile=' + s], check=True)
        elif k.endswith(('.jpg', '.png')):
            ims.append((k, p, s))
        else:
            shutil.copyfile(p, s)
    with ProcessPoolExecutor(4) as ex:
        list(ex.map(imagem, ims))
    with zipfile.ZipFile(zipe, 'w', zipfile.ZIP_DEFLATED) as z:
        for k in sorted(usa):
            z.write(os.path.join(destino, k), k)
    soma = lambda f: sum(os.path.getsize(x) for x in f)
    print('arquivos do site:', len(arq), '| no pacote:', len(usa))
    print('ficaram de fora (ninguém usa):', fora)
    for n, exts in (('fotos', ('.jpg', '.png', '.webp')), ('vídeos', ('.mp4',)), ('código', ('.html', '.css', '.js'))):
        ks = [k for k in usa if k.endswith(exts)]
        print(f'{n}: {soma(usa[k] for k in ks) / 1e6:.2f} -> {soma(os.path.join(destino, k) for k in ks) / 1e6:.2f} MB')
    print(f'pacote: {os.path.getsize(zipe) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
