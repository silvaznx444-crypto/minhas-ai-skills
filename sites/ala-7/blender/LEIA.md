# Personagens no Blender

Todos originais. Cada comando gera um `.glb` em `saida/<nome>/`, que vai para `modelos/`.

    pip install bpy==5.3.1 scipy pillow
    npm pack ara3d-data@1.4.0 && tar xzf ara3d-data-1.4.0.tgz
    export DADOS=package/assets
    python nico.py
    python pessoa.py iris     # também caio e zelia
    python chiado.py chiado

`pk.py` lê os dados, `corpo.py` monta corpo e pele, `comum.py` reúne as peças comuns e `cfg.py` guarda rosto, roupa e cores de cada um.

Base humana, pele, cabelo e malhas de roupa: MakeHuman, licença CC0 1.0 (via pacote `ara3d-data`).
Rostos (mistura de formas), pintura das roupas, acessórios e o Chiado: feitos nestes arquivos.
