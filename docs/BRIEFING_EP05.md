# EP05: briefing aprovado (piloto da infra_v2)

**Registrado em 10/12/2026**, a partir das instruções do proprietário. Nenhuma etapa de produção foi iniciada:
- sem modelagem;
- sem storyboard;
- sem render.

## Identificação

| Item | Valor |
|---|---|
| Canal | De Olho no Invisível |
| Tema aprovado | **Como o chuveiro elétrico aquece a água em segundos?** |
| Referência técnica | Lorenzetti Maxi Ducha Ultra, 220 V, 5.500 W, resistência plana |
| Formato | Vertical, 1080 × 1920, 30 fps |
| Infraestrutura | `infra_v2/` (oficial). Projeto previsto em `episodio_05_chuveiro/`, ligado à infra como no EP04 |

**Sobre a referência técnica.**
- O produto real é uma referência de engenharia (potência, tensão, tipo de resistência).
- Para evitar uso de marca, a modelagem e a narração seguem o Manual: personagem original, sem logotipos.
- Decidir com o proprietário se a marca aparece. **Pendente.**

## Narração

| Item | Valor |
|---|---|
| Fornecedor e voz | ElevenLabs, voz "Will - Deep, Smooth and Affectionate" |
| Velocidade | **Original, sem aceleração posterior** (confirmação do proprietário) |
| Arquivo recebido | `Ep._5.mp3` (upload da sessão de 10/12/2026) |
| SHA-256 | `3e5b3542df6cf80e5a4d854c166c16a43fb7e34c1b0f79f087b787c1c8e6cd27` |
| Medidas (ffprobe/ebur128, 10/12/2026) | 146,991 s; MP3 128 kb/s; 44,1 kHz; mono; −21,6 LUFS integrado; pico −2,2 dBFS; LRA 3,7 LU |
| Metadado | `encoder: Lavf63.1.102`: o arquivo passou por ffmpeg/libav depois da geração. Isso não indica mudança de velocidade, que o proprietário confirmou ser original |
| **Licença** | **Pendente de confirmação.** Ver `docs/LICENCAS_E_PROCEDENCIA.md` §1 |
| Git | **Nunca versionado**, independentemente da licença (decisão do proprietário). O `.gitignore` cobre `episodio_05_*` |

A narração aprovada não muda (Manual C3): sem nova geração, sem mudar a velocidade, sem cortes, salvo autorização.

## Estrutura narrativa aprovada (ordem)

1. Boneco tomando banho e levando um choque.
2. Investigação do interior do chuveiro.
3. Entrada da água.
4. Acionamento hidráulico por diafragma.
5. Fechamento dos contatos elétricos.
6. Resistência e efeito Joule.
7. Transferência de calor.
8. Comparação entre vazões.
9. Controle de potência.
10. Desligamento automático.
11. Aviso de segurança elétrica.
12. Boneco tomando banho feliz depois da correção feita por um profissional.
13. Chamada para curtir e seguir o canal.
14. **Sem vinheta adicional.**

## Antes da F4 (pré-produção)

- **Roteiro oficial**, a ser fornecido pelo proprietário.
  - É a referência de conteúdo.
  - O Whisper só verifica (Manual C3).
- **Licença da narração confirmada**, com evidência do plano ativo na data da geração.
- **Preferências da Parte B do Manual**, a confirmar para este episódio:
  - avisos de dramatização na tela;
  - música;
  - personagem.
- **Pontos que exigem cuidado científico**, a validar com testes numéricos antes da animação (Manual A1):
  - P = V²/R (5.500 W a 220 V dão R ≈ 8,8 Ω e I ≈ 25 A);
  - ΔT = P / (ṁ·c) por vazão;
  - acionamento por pressão (diafragma);
  - segurança elétrica: aterramento, DR, bitola do cabo e disjuntor;
  - números do modelo do episódio, declarados como tal.
- **Choque e segurança: tratar com responsabilidade.**
  - Sem dramatização que ensine prática perigosa.
  - O aviso de segurança e a correção feita por um profissional são parte do roteiro aprovado.
