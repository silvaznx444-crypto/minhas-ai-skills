# Nico Faísca no Blender

Personagem original. Gera `saida/nico.glb`, que vai para `modelos/`.

    pip install bpy==5.3.1 scipy pillow
    npm pack ara3d-data@1.4.0 && tar xzf ara3d-data-1.4.0.tgz
    DADOS=package/assets python nico.py

Base humana, pele, cabelo e malhas de roupa: MakeHuman, licença CC0 1.0 (via pacote `ara3d-data`).
Rosto (mistura de formas), pintura da roupa, mochila-rádio, óculos e lanterna: feitos em `corpo.py` e `nico.py`.
