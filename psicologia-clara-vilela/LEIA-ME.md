# Clara Vilela · Psicologia (modelo)

Página de psicologia clínica: site estático, sem build. Abra o `index.html` no navegador ou publique a
pasta inteira em qualquer hospedagem (Vercel, Netlify, servidor comum).

## O que trocar

Tudo está no `index.html`, salvo onde indicado.

- **Nome e CRP**: "Clara Vilela" e "CRP 06/000000" aparecem no topo, no Sobre, no rodapé e no `<head>`
  (título, descrição e dados estruturados). O Código de Ética pede nome completo e CRP em toda divulgação.
- **WhatsApp**: o número `5511900000000` está nos links `https://wa.me/...` (agendamento, chamado final,
  rodapé). O botão do agendamento monta a mensagem sozinho: troque o nome dela no `data-nome="Clara"`
  do bloco `#agendar`, e o texto do balão logo abaixo.
- **E-mail, Instagram e endereço**: rodapé e chamado final.
- **Fotos**: ficam em `assets/img/`. O retrato do hero é `foto-clara.webp` (troque pela foto da
  profissional), o consultório do Sobre é `foto-consultorio.webp`, os cartões de atendimento usam
  `foto-online-sessao.webp` e `foto-presencial.webp`, e as capas dos conteúdos são
  `foto-ansiedade.webp`, `foto-esgotamento.webp` e `foto-online.webp`.
- **Cores**: no começo do `assets/css/style.css` (`--terra`, `--floresta`, `--marfim`...).

## O que a página faz

Rolagem suave (Lenis, licença MIT), revelações ao rolar, cursor e botões magnéticos (só com mouse),
exercício de respiração guiada, abas da abordagem, perguntas frequentes, agendamento que monta a
mensagem do WhatsApp (nada é salvo no site) e o CVV (188) no rodapé. Com "reduzir movimento" ligado no
sistema, as animações param e o conteúdo aparece direto.

## Fontes e imagens

Fraunces e Instrument Sans (Google Fonts, licença SIL Open Font License), dentro de `assets/fonts/`.
As fotos foram geradas com IA no Gravyx (Nano Banana 2.1); a pessoa do retrato não existe. As artes de
luz e sombra (a pílula do título e o fundo do chamado final) foram geradas por código para este modelo.
