# Aplicativo de projeção de RPG - DungeonView

## 1. Identidade visual e ícone da aplicação

Nome do aplicativo: DungeonView

Utilizar o seguinte SVG como ícone principal da aplicação:

```
data:image/svg+xml;utf8,<svg width='200' height='200' viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'><text x='50%' y='55%' text-anchor='middle' dominant-baseline='middle' font-size='120'>📜</text><text x='50%' y='55%' text-anchor='middle' dominant-baseline='middle' font-size='120' transform='scale(0.85 0.85) translate(35 20)'>🗡️</text></svg>
```

O ícone representa um pergaminho com uma espada sobreposta, remetendo à temática de aventuras e RPG.

Utilizá-lo:

- Como favicon;
- Na identificação visual da aplicação;
- Como ícone da PWA, gerando os arquivos necessários nos tamanhos apropriados, preservando a composição original.

Não substituir por ícones genéricos ou emojis diferentes.

## 2. Navegação e manipulação do tabuleiro durante a execução

A tela de execução deverá oferecer recursos para que o mestre ajuste o enquadramento e a escala do mapa projetado sem precisar retornar à tela de configuração.

Esses controles deverão ficar inicialmente ocultos, para não comprometer a imersão durante a partida.

### 2.1. Menu flutuante

Adicionar um pequeno botão de menu hamburger, posicionado em um dos cantos da projeção, preferencialmente no canto superior esquerdo.

Características:

- Fundo escuro e translúcido;
- Ícone hamburger de fácil identificação;
- Dimensões reduzidas;
- Baixa interferência visual;
- Opacidade reduzida quando não estiver em interação;
- Deve permanecer acessível durante a projeção.

Ao clicar, deverá abrir um painel flutuante com os controles do tabuleiro.

Ao clicar novamente, o painel deverá desaparecer.

Também permitir fechar o painel pressionando ESC, desde que isso não interfira na navegação de retorno ou no comportamento de tela cheia.

O painel deverá conter:

**Controles de visualização:**

- Zoom In (+);
- Zoom Out (-);
- Restaurar zoom padrão;
- Centralizar tabuleiro.

**Controles de deslocamento:**

- Mover para cima;
- Mover para baixo;
- Mover para a esquerda;
- Mover para a direita.

**Navegação:**

- Retornar à tela inicial/configuração.

O botão de menu deverá ser o único elemento permanentemente visível na projeção, além do mapa e dos efeitos ambientais.

### 2.2. Zoom In e Zoom Out

Implementar controle de ampliação e redução do mapa.

O objetivo é permitir que o mestre ajuste o tamanho dos tiles projetados de acordo com as dimensões físicas da base do tabuleiro, a resolução do projetor e a área de projeção disponível.

Requisitos:

- Zoom In aumenta o tamanho do mapa e consequentemente dos tiles;
- Zoom Out reduz o tamanho do mapa e consequentemente dos tiles;
- O zoom deverá ser aplicado à imagem do mapa e a todas as camadas ambientais que dependam das coordenadas do mapa;
- Manter a proporção original da imagem;
- Estabelecer limites mínimos e máximos de ampliação;
- Permitir retornar rapidamente ao zoom padrão;
- Evitar distorções da imagem.

Preferencialmente, utilizar transformações CSS com `scale()`.

O zoom deverá ser independente dos efeitos ambientais que ocupam toda a tela, como relâmpagos e iluminação geral.

### 2.3. Deslocamento do tabuleiro (Pan)

Implementar a possibilidade de deslocar o mapa em todas as direções.

O deslocamento deverá permitir que o mestre posicione uma região específica do mapa na área projetada, sem alterar o tamanho dos tiles.

Disponibilizar:

- Botão para cima;
- Botão para baixo;
- Botão para esquerda;
- Botão para direita.

Além dos botões, implementar suporte ao deslocamento por interação direta com o mapa:

- Arrastar com o mouse;
- Arrastar com o dedo em dispositivos com tela sensível ao toque.

O deslocamento deverá ser suave e preciso.

Criar limites configuráveis para impedir que o mapa seja deslocado completamente para fora da área de projeção, quando isso não for desejado.

O posicionamento deverá ser independente do zoom.

### 2.4. Comportamento combinado de Zoom e Pan

O sistema deverá utilizar um mecanismo único de transformação do mapa, evitando que as operações de zoom e deslocamento causem conflitos.

Utilizar uma estrutura conceitual semelhante a:

```
ProjectionViewport
    └── MapTransform
          ├── MapImage
          ├── WeatherLayer
          └── AmbientLayer
```

As transformações de escala e deslocamento deverão manter o alinhamento entre o mapa e os efeitos ambientais associados às coordenadas do cenário.

Os efeitos que representam fenômenos atmosféricos globais, como iluminação, relâmpagos e sombras sobre toda a projeção, poderão permanecer em uma camada independente, sem acompanhar o zoom.

### 2.5. Atalhos de teclado

Implementar atalhos para facilitar a operação durante a partida:

| Tecla  | Ação                                                 |
| ------ | ---------------------------------------------------- |
| + ou = | Zoom In                                              |
| -      | Zoom Out                                             |
| 0      | Restaurar zoom                                       |
| Setas  | Deslocar tabuleiro                                   |
| H      | Exibir/ocultar menu                                  |
| ESC    | Fechar menu ou sair da projeção, conforme o contexto |

Os atalhos não deverão ser executados quando o usuário estiver interagindo com campos de formulário ou outros controles de entrada.

## 3. Atualização da estrutura da tela de execução

A estrutura da projeção deverá ser organizada da seguinte maneira:

```
ProjectionView
│
├── ProjectionViewport
│   │
│   ├── MapTransform
│   │   ├── MapLayer
│   │   ├── WeatherLayer
│   │   └── AmbientLayer
│   │
│   └── GlobalLightingLayer
│
└── FloatingControls
    │
    ├── HamburgerButton
    │
    └── ControlsPanel
        ├── ZoomControls
        ├── PanControls
        ├── ResetView
        └── BackToConfiguration
```

## 4. Atualização dos critérios de conclusão

Acrescentar aos critérios de conclusão do projeto:

12. Exibir corretamente o ícone personalizado da aplicação.
13. Exibir o menu hamburger translúcido durante a projeção.
14. Abrir e fechar o painel de controles.
15. Aumentar e reduzir o zoom do mapa.
16. Deslocar o tabuleiro nas quatro direções.
17. Permitir deslocamento por arrastar com mouse e toque.
18. Manter o alinhamento das camadas durante as transformações.
19. Restaurar o enquadramento padrão.
20. Retornar à tela de configuração sem perder a cena atual.

Priorizar uma experiência de operação simples, permitindo que o mestre manipule o tabuleiro rapidamente, sem interromper a narrativa da partida.

**Uma decisão técnica que considero importante:** mantenha dois sistemas de coordenadas: um para o mapa (que acompanha zoom e deslocamento) e outro para os efeitos atmosféricos globais (que ocupam a projeção inteira). Isso evita que, ao ampliar o mapa, por exemplo, um relâmpago também seja ampliado ou que a chuva global fique desproporcional.

Assim, você terá liberdade para ampliar os tiles e reposicionar o mapa sem comprometer a ambientação.