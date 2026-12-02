# 📜🗡️ DungeonView

**DungeonView** é uma aplicação web progressiva (PWA) desenvolvida para projeção de mapas de RPG de mesa em projetores, TVs ou mesas digitais. Focado na imersão e agilidade durante as sessões, o aplicativo permite que o Mestre (GM) ajuste o enquadramento, a escala dos *tiles* e os efeitos climáticos em tempo real sem interromper o fluxo da narrativa.

---

## ✨ Principais Funcionalidades

* **Projeção Imersiva e Limpa:** Interface projetada para ocultar controles desnecessários durante a partida, mantendo apenas o mapa, os efeitos e um discreto botão de menu translúcido no canto da tela.
* **Ajuste Dinâmico de Escala (Zoom):** Ampliação e redução suaves do mapa para calibrar o tamanho físico dos *tiles* de acordo com a resolução do projetor ou tamanho das miniaturas na mesa, preservando a proporção original sem distorções.
* **Navegação Livre (Pan):** Deslocamento fluido do tabuleiro nas quatro direções via botões dedicados, teclado ou interação direta (arrastar com o mouse ou toque na tela), com limites configuráveis para não perder o mapa de vista.
* **Sistema de Camadas Independentes:** Separação arquitetural entre as camadas vinculadas às coordenadas do mapa (cenário, efeitos climáticos locais) e os efeitos atmosféricos globais (iluminação, sombras e relâmpagos em tela cheia), garantindo que o zoom não distorça a ambientação geral.
* **Suporte PWA:** Configurado como Progressive Web App, permitindo instalação direta no dispositivo e execução em tela cheia com identidade visual temática (pergaminho e espada).
* **Preservação de Estado:** Retorno rápido à tela de configuração para ajustes sem perder o estado da cena em andamento.

---

## ⌨️ Atalhos de Teclado

Para agilizar a operação do Mestre durante a sessão, o **DungeonView** conta com atalhos rápidos (desativados automaticamente quando campos de texto estão em foco):

| Tecla | Ação |
| :--- | :--- |
| `+` ou `=` | Aumentar Zoom (*Zoom In*) |
| `-` | Diminuir Zoom (*Zoom Out*) |
| `0` | Restaurar zoom padrão |
| `Setas Direcionais` | Deslocar o tabuleiro (Cima, Baixo, Esquerda, Direita) |
| `H` | Exibir ou ocultar o painel de controles flutuante |
| `ESC` | Fechar o painel de controles ou sair do modo de projeção |

---

## 🏗️ Arquitetura de Projeção

O sistema utiliza um pipeline único de transformação (`MapTransform`) baseado em transformações CSS (`scale` e `translate`) para evitar conflitos entre zoom e deslocamento, mantendo a sincronia entre o mapa e seus efeitos locais, enquanto isola a iluminação global:

```text
ProjectionView
├── ProjectionViewport
│   ├── MapTransform          # Aplica Zoom e Pan sincronizados
│   │   ├── MapLayer          # Imagem base do tabuleiro/mapa
│   │   ├── WeatherLayer      # Efeitos climáticos ancorados ao cenário
│   │   └── AmbientLayer      # Elementos ambientais locais
│   └── GlobalLightingLayer   # Iluminação, sombras e relâmpagos globais (independente de escala)
└── FloatingControls
    ├── HamburgerButton       # Gatilho discreto e translúcido
    └── ControlsPanel
        ├── ZoomControls
        ├── PanControls
        ├── ResetView
        └── BackToConfiguration
```

---

## 🚀 Como Executar

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/marcosmorise/dungeonview.git
   cd dungeonview
   ```

2. **Instale as dependências e inicie o servidor local:**
   *(Adapte os comandos abaixo caso utilize apenas arquivos estáticos ou um bundler específico)*
   ```bash
   npm install
   npm run dev
   ```

3. **Acesse no navegador:**
   Abra o endereço local exibido no terminal (ex: `http://localhost:5173` ou `http://localhost:3000`). Para melhor experiência em mesas presenciais, utilize o modo de tela cheia do navegador (`F11`) ou instale como PWA.

---

## 📄 Licença

Este projeto está sob a licença MIT. Sinta-se à vontade para usar, modificar e adaptar para suas campanhas de RPG!
