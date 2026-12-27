# Passadas gravadas

`js/passadas.js` vem de pessoas reais: **The 100STYLE Dataset - Ian Mason**, licença CC BY 4.0
(https://www.ianxmason.com/100style/), nos esqueletos GLB de `codepawl/100style-glb` no Hugging Face.
O crédito precisa continuar no jogo. Mudanças feitas: escolha de trechos retos, média das passadas, fechamento em ciclo e ajuste ao nosso esqueleto.

    mkdir clip   # baixe skeleton/<Clipe>/<Clipe>_skeleton.glb como clip/<Clipe>.glb
    python assa.py   # precisa de numpy e scipy; gera passadas.js
