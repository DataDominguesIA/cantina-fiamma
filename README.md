# Cantina Fiamma — site institucional para restaurante

Projeto de portfólio: site institucional de um **restaurante italiano fictício** com parque infantil, rodízio, eventos e bolos sob encomenda. Estático (HTML, CSS e JavaScript puros), pensado para celular primeiro e com um modo leve para aparelhos mais simples.

> Todos os nomes, textos, endereços, telefones e imagens são fictícios ou ilustrativos. Qualquer semelhança com estabelecimentos reais é coincidência.

![Capa no desktop](docs/desktop-capa.jpg)

## O que tem no projeto

- **3 páginas:** início, parque infantil e aniversários/eventos.
- **Identidade visual "rústico italiano noturno":** pedra escura, vinho, dourado e creme, com Playfair Display e Inter.
- **Status em tempo real:** mostra "Aberto agora" ou "Fechado" e destaca o dia atual na tabela de horários.
- **Galerias com tela cheia** (lightbox), rolagem contínua de fotos e filtros por categoria.
- **Botões de WhatsApp** com mensagem pronta (reserva, orçamento de evento, encomenda de bolo).
- **SEO básico:** títulos e descrições por página, Open Graph, Twitter Card e dados estruturados (JSON-LD `Restaurant`).
- **Acessibilidade:** navegação por teclado, `aria-label`, respeito a `prefers-reduced-motion`.

## Desempenho em celular

Em telas de até 1023 px (ou toque), o site entra no **modo leve**:

- não carrega GSAP, ScrollTrigger nem Lenis;
- vídeos só carregam quando aparecem na tela (`preload="none"` + `IntersectionObserver`);
- imagens do topo carregam sob demanda;
- animações decorativas infinitas são desligadas (medido: de ~200 para ~20 animações em execução).

No desktop entram as animações de rolagem (GSAP + ScrollTrigger + Lenis).

![Capa no celular](docs/mobile-capa.jpg)

## Como rodar

Não há build nem dependências. Abra o `index.html` no navegador, ou sirva a pasta:

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

No desktop, as animações carregam GSAP, ScrollTrigger e Lenis por CDN (jsDelivr) e as fontes pelo Google Fonts, então é preciso internet.

## Como adaptar para um cliente

1. **Textos e marca:** troque "Cantina Fiamma", o endereço, os telefones e as redes sociais nos três `.html` (procure por `Fiamma`, `Rua das Oliveiras`, `(00)` e `seurestaurante`).
2. **WhatsApp:** troque `5500000000000` pelo número do cliente (formato `55` + DDD + número).
3. **Imagens:** as imagens em `img/site/` são ilustrações geradas (`ph-*.webp`). Substitua pelas fotos reais mantendo o nome do arquivo e comprimindo em `.webp`. Cada foto tem uma miniatura `t-ph-*.webp`.
4. **Vídeos:** os arquivos em `video/` são placeholders. Use vídeos curtos, verticais e sem áudio.
5. **SEO:** troque `https://seu-dominio.com.br` pelo domínio real (`canonical`, `og:url`, JSON-LD), gere um `sitemap.xml` e ajuste o `robots.txt`.
6. **Horários:** a tabela de horários e o status "aberto/fechado" usam os horários definidos no HTML e no `script.js`.

## Estrutura

```
index.html      página inicial
parque.html     parque infantil, galeria e equipe
eventos.html    aniversários, benefícios e bolos
style.css       estilos (inclui o modo leve para celular)
script.js       comportamento: menu, galerias, status, animações
img/site/       imagens ilustrativas (placeholders)
video/          vídeos placeholder
docs/           imagens usadas neste README
```

## Tecnologias

HTML5 · CSS3 (variáveis, grid, flexbox) · JavaScript puro · GSAP + ScrollTrigger + Lenis (somente desktop) · Google Fonts.

## Autor

Criado por **Domingues**.

## Licença

Código sob licença MIT (ver `LICENSE`). As imagens são ilustrações geradas para este projeto.
