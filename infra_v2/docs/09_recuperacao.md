# 9. Instruções de recuperação

## Contêiner novo (tudo se perdeu, menos o git)

```bash
cd videos/infra_v2
bash instalar.sh                                   # cerca de 1 min: npm (versões fixas), venv, pip, modelos Kokoro/Whisper com SHA-256
python3 ferramentas/storyboard.py poc_pendulo      # confere o storyboard (hash igual ao registrado)
.venv/bin/python -I ferramentas/render_quadros.py poc_pendulo --perfil previa --processos 4
.venv/bin/python -I ferramentas/montar.py  poc_pendulo --perfil previa
.venv/bin/python -I ferramentas/validar.py poc_pendulo --perfil previa
```

- Os quadros saem **idênticos bit a bit** aos originais (render determinístico).
- A montagem registra os SHA‑256 dos MP4 em `saida/montagem_<perfil>.json`.
- A biblioteca de áudio (`som/bib/`, fora do git) volta pelo registro, com o SHA‑256 conferido (testado):
  - efeitos: `python3 -I ferramentas/buscar_freesound.py poc_pendulo/som/fontes_freesound.json poc_pendulo/som/bib/freesound --restaurar`
  - música: `curl -s -o poc_pendulo/som/bib/mixkit/168.mp3 <url_arquivo de som/mix.json>`; o SHA está em `mix.json`.

## Render interrompido

Rode **o mesmo comando** de novo. O orquestrador:
- confere o SHA‑256 de cada quadro;
- move corrompidos, órfãos e obsoletos para `_descartados/<data>/` (nunca apaga);
- remove restos de captura interrompida;
- renderiza só o que falta e verifica as emendas.

Para ver o que seria feito, sem fazer: `--simular`.

## Render parado pela verificação ("PARADA … salto / quase preto / não decodifica")

Ele parou de propósito. Abra o arquivo indicado em `_tmp_*`, compare com o quadro anterior e corrija a cena ou o storyboard. Não force a continuação.

## Mudou algo e quero saber o que muda na imagem

O manifesto guarda o registro (perfil, motor, cenas, física, plano, plano anterior). Só os planos cujo registro mudou são re-renderizados. Compare os SHA antes e depois:

```bash
(cd <projeto>/quadros/previa && sha256sum P*/q*.png) > antes.sha
# … mudança e render …
(cd <projeto>/quadros/previa && sha256sum P*/q*.png) | diff antes.sha -
```

## Kit original

`kit_original/claude-animation-skills-ptbr.zip`, SHA‑256 em `kit_original/PROCEDENCIA.md`. Extraia sempre em outro diretório.

## Episódios anteriores

Não dependem da infra v2. Cada um se recupera pelo próprio ramo e mecanismo (`VERSAO_1.0.0/verificar_recuperacao.py` no Ep. 02).
