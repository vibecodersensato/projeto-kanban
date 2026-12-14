<p align="center">
  <img src="assets/logo.png" alt="Logo do Quadro Vivo" width="120">
</p>

<p align="center">
  <a href="https://vibecodersensato.github.io/projeto-kanban/">Abrir o Quadro Vivo</a>
</p>

# Quadro Vivo

Organizador visual individual de tarefas por etapa para projetos pessoais e trabalhos para clientes, criado para dar visibilidade rápida do que está em andamento, evitar acúmulo de tarefas simultâneas e ajudar a cumprir prazos. Funciona sem necessidade de cadastro, mantendo seus dados sob seu controle no próprio dispositivo.

## Para quem é

- **Quem organiza projetos pessoais e pedidos de clientes:** acompanha etapas, prazos e prioridades do dia a dia com clareza, podendo operar pelo computador ou celular e sem depender apenas do mouse.

## Funcionalidades

- **Quadro inicial e persistência local:** abre imediatamente com as colunas `A fazer`, `Fazendo` e `Feito` e mantém seus cartões salvos automaticamente no navegador entre visitas.
- **Criação de cartões com prazo:** permite criar cartões com título de até 100 caracteres (com contador em tempo real) e prazo opcional.
- **Movimentação acessível:** move cartões entre colunas e dentro da própria coluna com arrastar dinâmico (no mouse pelo cartão inteiro; no celular pela alça dedicada com soltura direta ou troca automática pelas abas do topo, mantendo o espaço pontilhado de encaixe) ou sem arrastar pelo menu único de ações (`⋯`) no cartão e pela janela de detalhes aberta ao clicar no cartão, adaptando-se automaticamente em dispositivos híbridos.
- **Destaque de prazos e tema:** destaca cartões **Vencido**, **Vence hoje** e **Concluído** com cor, ícone e texto, além de alternar entre tema claro e tema escuro.
- **Edição completa e etiquetas:** permite abrir um cartão para editar título, descrição (até 1.000 caracteres), prazo e até 5 etiquetas coloridas (com sugestão rápida das já usadas) ou excluí-lo com confirmação.
- **Reordenação e busca:** permite reordenar cartões dentro da mesma coluna (arrastando ou por botões acessíveis) e filtrar o quadro por etiqueta ou texto.
- **Múltiplos quadros e colunas:** permite gerenciar até 10 quadros independentes e personalizar de 1 a 8 colunas por quadro, com limite opcional por coluna e resumo de prazos.
- **Arquivamento e cópia de segurança:** permite arquivar e restaurar cartões concluídos, além de exportar e restaurar todos os quadros em arquivo JSON.

## Tecnologias

- HTML5, CSS3 e JavaScript (ES Modules) puros
- Armazenamento local do navegador (`localStorage`)
- Node.js v26.13.1 (`node --test`) para testes automatizados em desenvolvimento
- Hospedagem estática no GitHub Pages

## Estrutura do projeto

```text
app/
├── index.html          # Página principal da aplicação
├── assets/             # Logo e ícones do navegador
├── css/                # Tokens de tema claro/escuro e estilos responsivos
├── js/
│   ├── domain/         # Regras de quadro, cartões, prazos e persistência local
│   └── ui/             # Renderização do quadro, movimentação acessível e tema
└── tests/              # Testes automatizados em Node.js
```

## Como rodar

### Pré-requisitos

- Navegador web moderno (Chrome, Edge, Firefox ou Safari)
- Node.js v26+ (apenas para servidor local de desenvolvimento, testes e formatação)

### Comandos

| Ação | Comando |
|---|---|
| Rodar em desenvolvimento | `npx serve .` |
| Rodar os testes | `node --test` |
| Verificar formatação | `npx prettier --check .` |

## Este projeto foi criado com Urdume

<a href="https://github.com/gustavoguanabara/urdume"><picture><source media="(prefers-color-scheme: dark)" srcset="urdume/imgs/urdume-flat-light.png"><img src="urdume/imgs/urdume-flat-dark.png" width="80" align="left" alt="Símbolo do Urdume"></picture></a>

Este projeto foi especificado e construído com o **Urdume**, uma estrutura para criar software conversando com agentes de IA, com a especificação antes do código. O Urdume foi criado pelo professor Gustavo Guanabara, do Curso em Vídeo. [Conheça o Urdume](https://github.com/gustavoguanabara/urdume).

<br clear="left">
