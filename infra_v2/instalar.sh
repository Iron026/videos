#!/usr/bin/env bash
# Instala tudo o que a infra v2 precisa, do zero, num contêiner novo (sem GPU, sem nada na máquina do usuário).
# Idempotente. Uso: bash infra_v2/instalar.sh
set -euo pipefail
R="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; cd "$R"
command -v ffmpeg >/dev/null || { echo "falta ffmpeg"; exit 1; }
(cd motor && npm install --ignore-scripts --no-audit --no-fund)          # three 0.170.0, playwright 1.63.0, montserrat
[ -x .venv/bin/python ] || python3 -m venv .venv
.venv/bin/python -m pip install -q -r requirements.txt
mkdir -p modelos
baixar() { [ -s "modelos/$1" ] || curl -fsSL -o "modelos/$1" "$2"; echo "$3  modelos/$1" | sha256sum -c -; }
baixar kokoro-v1.0.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx 7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5
baixar voices-v1.0.bin  https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin  bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d
# Whisper "small" (faster-whisper) — o servidor Xet do Hugging Face é bloqueado aqui; o download comum funciona:
HF_HUB_DISABLE_XET=1 .venv/bin/python -c "from faster_whisper import WhisperModel; WhisperModel('small', device='cpu', compute_type='int8', download_root='modelos/whisper')" >/dev/null
echo "infra v2 instalada"
