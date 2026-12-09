# CrecheCanina - Presença (Paraíso das Patas)

![React 19](https://img.shields.io/badge/React-19-142e53?style=flat-square&logo=react&logoColor=fffe42)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-142e53?style=flat-square&logo=typescript&logoColor=fffe42)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-142e53?style=flat-square&logo=tailwindcss&logoColor=fffe42)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_Realtime-142e53?style=flat-square&logo=supabase&logoColor=fffe42)
![PWA](https://img.shields.io/badge/PWA-Standalone_%2B_Offline-142e53?style=flat-square)

Aplicação SPA **mobile-first** (Progressive Web App) desenvolvida para controle operacional de check-in e check-out de cães em creches e daycares. Projetada para operação de alta velocidade no pátio (gestos de deslizar e interações de 1 toque), persistência resiliente offline-first, analytics de ocupação horária e comunicação direta com tutores.

---

## Principais Funcionalidades

### Operação Mobile-First e PWA
- **Gestos Swipe-to-Action (`react-swipeable`)**: Nos cards do painel diário, deslizar para a **direita** registra a entrada (check-in) com feedback visual verde; deslizar para a **esquerda** em cães ativos abre o fluxo de saída (check-out) com feedback visual vermelho.
- **Alertas Operacionais Automáticos**: Análise por expressão regular (`parseAlerts`) sobre as observações fixas do cão para fixar crachás persistentes de **MEDICAÇÃO** e **ATENÇÃO** diretamente no cabeçalho do card.
- **Check-out sem Teclado Virtual (Quick Tags)**: Matriz de seleção múltipla com alvos de toque largos para registrar o resumo do dia (alimentação, medicação, comportamento, banho/tosa) sem digitação manual.
- **Captura Fotográfica Nativa (HTML5)**: Acionamento direto da câmera traseira (`capture="environment"`) no modal de check-out com conversão em Base64 via `FileReader`, mini-preview instantâneo e persistência vinculada ao check-in.
- **Tema Dinâmico Light/Dark Mode**: Alternância fluida entre modo claro e modo escuro de alto contraste (otimizado para leitura sob luz solar direta no pátio).

### Comunicação e Relatórios PWA-Strict
- **WhatsApp One-Click**: Botão dedicado nos cards concluídos para abrir conversa direta (`https://wa.me/`) com mensagem pré-formatada contendo nome do tutor, nome do cão e tempo exato de permanência.
- **Exportação Compatível com Standalone**: Geração de relatórios em **PDF**, **CSV**, **JSON** e **Texto** utilizando **Web Share API** (`navigator.share`) em dispositivos móveis e download programático via `Blob` URL como fallback — eliminando bloqueios causados por `window.open`, `window.confirm` e `window.alert`.

### Visibilidade e Analytics
- **Portal Público do Tutor (`/status/:dogId`)**: Rota pública somente leitura para tutores acompanharem em tempo real o status do dia ("Em Atividade" ou "Descansando em Casa"), a linha do tempo de horários, as tags do dia e a foto de check-out — expondo exclusivamente campos não-sensíveis.
- **Mapa de Calor Operacional (Heatmap)**: Grade CSS Grid cruzando horários cheios (`07h` às `18h`) pelos últimos 7 dias com escala de densidade cromática (`0`, `1-10`, `11-30`, `31+ Pico`), destacando os horários de maior demanda de equipe no pátio.
- **Frequência Semanal (Recharts)**: Gráfico interativo dos últimos 7 dias com identificação automática de pico e filtragem de histórico por data.

---

## Tecnologias Utilizadas

| Camada | Tecnologia | Finalidade |
| :--- | :--- | :--- |
| Interface & Core | React 19, TypeScript | Componentização tipada e estado reativo |
| Estilização | Tailwind CSS v4 | Design system responsivo com Light/Dark Mode nativo |
| Gestos Mobile | `react-swipeable` | Interações de deslizar com tolerância vertical (`delta: 50`) |
| PWA & Build | Vite, `vite-plugin-pwa` (Workbox) | Manifest, Service Worker, cache offline e modo Standalone |
| Banco & Tempo Real | Supabase (`@supabase/supabase-js`) | PostgreSQL, RLS e sincronização Realtime entre dispositivos |
| Persistência Local | `localStorage` | Fallback resiliente e operação integral sem internet |
| Analytics | Recharts + CSS Grid | Gráfico de frequência semanal e Mapa de Calor horário |
| Relatórios | `jsPDF`, `jspdf-autotable` | Exportação de planilhas, PDFs tabulares e resumos diários |
| Ícones | `lucide-react` | Iconografia vetorial leve e consistente |

---

## Arquitetura e Decisões de Design

### 1. SPA de Rota Única (Tela Radar) com Modais Bottom-Sheet
A tela operacional principal (`DailyPanel`) permanece estaticamente montada ao fundo durante toda a sessão. Todas as telas secundárias — **Cadastro de Cães** (`DogDirectory`), **Histórico & Analytics** (`HistoryView`), **Configurações** (`ConfigView`), **Formulário de Cão** (`DogModal`), **Check-out** (`CheckoutModal`) e **Confirmações** (`ConfirmModal`) — operam como camadas estruturais do tipo **Bottom-Sheet**. Essa arquitetura elimina transições destrutivas de rota, preserva o contexto operacional e garante compatibilidade total com o sandboxing de PWAs instalados no iOS e Android.

### 2. Persistência Dual (Supabase + LocalStorage) e Barreiras de Integridade
A camada de serviços (`src/lib/dataService.ts`) abstrai o armazenamento em modo dual:
- Quando `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` estão configurados (via `.env` ou modal de Configurações), todas as operações utilizam PostgreSQL com atualizações em tempo real via Supabase Realtime.
- Na ausência de credenciais ou em cenários sem conectividade, a aplicação opera de forma transparente sobre as chaves `creche_local_dogs_v1` e `creche_local_checkins_v1`, com ferramenta integrada de migração posterior para a nuvem.
- **Validações de domínio**: bloqueio de check-ins duplicados para o mesmo `dog_id` na mesma data e bloqueio de check-out com `hora_saida` anterior à `hora_entrada` (validação em minutos absolutos tanto na UI quanto na camada de persistência).

### 3. Precisão Temporal sem Deslocamento UTC
Todas as rotinas de data (`getTodayDateString`, `shiftLocalDateString`, `fetchLast7DaysAttendance`, `generateHeatmapData`) calculam datas estritamente pelo calendário local do dispositivo (`America/Sao_Paulo`), sem dependência de bibliotecas externas e sem uso de `toISOString().split('T')[0]`. Isso elimina a virada prematura de data após as 21h (UTC-3). O cálculo de permanência (`calculateDuration`) também trata transições de meia-noite.

### 4. Modelagem de "Cães Irmãos"
Cães pertencentes à mesma família (ex.: *Zac e April*, *Ana, Bibi e Dora*) são modelados como **entidades independentes** na tabela `dogs`, cada qual com seu próprio `id`, histórico de check-ins, alertas de saúde, registro fotográfico e rota `/status/:dogId`, compartilhando o vínculo de `tutor_nome` e `telefone`. Essa decisão permite registrar entradas em horários distintos, ausências individuais ou observações específicas para apenas um dos irmãos sem acoplamento rígido.

### 5. Isolamento do Portal Público do Tutor
No ponto de entrada (`src/App.tsx`), a rota `/status/:dogId` é interceptada antes da montagem do painel administrativo (`AdminPanelApp`), evitando o carregamento de dados internos da creche. O componente `TutorPortalView` realiza projeção estrita de colunas públicas (`nome`, `data`, `hora_entrada`, `hora_saida`, `observacao_dia`, `foto_base64`), nunca expondo telefones, observações internas ou registros de terceiros.

---

## Como Rodar Localmente

### Requisitos
- **Node.js** 18 ou superior
- **npm** 9 ou superior

### 1. Clonar o repositório e instalar dependências
```sh
git clone https://github.com/SEU-USUARIO/creche-canina-presenca.git
cd creche-canina-presenca
npm install
```

### 2. Configurar variáveis de ambiente (`.env`)
Crie o arquivo `.env` na raiz do projeto a partir do modelo `.env.example`:
```sh
cp .env.example .env
```

Preencha as credenciais do seu projeto Supabase (no Vite, variáveis expostas ao cliente utilizam o prefixo `VITE_`):
```sh
VITE_SUPABASE_URL="https://seu-projeto.supabase.co"
VITE_SUPABASE_ANON_KEY="sua-chave-anon-publica"
```
> Nota: A configuração do Supabase é opcional para desenvolvimento local. Sem as variáveis, o sistema inicializa automaticamente em modo offline utilizando o `localStorage`. As credenciais (`SUPABASE_URL` e `SUPABASE_ANON_KEY`) também podem ser inseridas diretamente pela aba **Configurações** na interface.

### 3. Provisionar tabelas no Supabase (Opcional — Modo Nuvem)
Execute o script SQL abaixo no **SQL Editor** do painel Supabase:
```sql
CREATE TABLE IF NOT EXISTS public.dogs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL,
  tutor_nome TEXT NOT NULL,
  telefone TEXT NOT NULL,
  observacoes TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.checkins (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  dog_id UUID NOT NULL REFERENCES public.dogs(id) ON DELETE CASCADE,
  data DATE NOT NULL DEFAULT CURRENT_DATE,
  hora_entrada TIME NOT NULL DEFAULT CURRENT_TIME,
  hora_saida TIME,
  observacao_dia TEXT,
  foto_base64 TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.checkins ADD COLUMN IF NOT EXISTS foto_base64 TEXT;

CREATE INDEX IF NOT EXISTS idx_checkins_data ON public.checkins(data);
CREATE INDEX IF NOT EXISTS idx_checkins_dog_id ON public.checkins(dog_id);
CREATE INDEX IF NOT EXISTS idx_checkins_dog_data ON public.checkins(dog_id, data);
CREATE INDEX IF NOT EXISTS idx_dogs_ativo ON public.dogs(ativo);
CREATE INDEX IF NOT EXISTS idx_dogs_nome ON public.dogs(nome);

ALTER TABLE public.dogs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir leitura total para anon" ON public.dogs FOR SELECT USING (true);
CREATE POLICY "Permitir inserção total para anon" ON public.dogs FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualização total para anon" ON public.dogs FOR UPDATE USING (true);
CREATE POLICY "Permitir exclusão total para anon" ON public.dogs FOR DELETE USING (true);

CREATE POLICY "Permitir leitura de checkins" ON public.checkins FOR SELECT USING (true);
CREATE POLICY "Permitir inserção de checkins" ON public.checkins FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir atualização de checkins" ON public.checkins FOR UPDATE USING (true);
CREATE POLICY "Permitir exclusão de checkins" ON public.checkins FOR DELETE USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.dogs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.checkins;
```

### 4. Executar em desenvolvimento e validar build
```sh
npm run dev
```
A aplicação estará disponível em `http://localhost:3000`.

Comandos adicionais de verificação e produção:
```sh
npm run lint
npm run build
npm run preview
```

---

## Como Instalar no Celular (PWA)

A aplicação utiliza Web App Manifest e Service Worker (`vite-plugin-pwa`) para rodar em tela cheia (**Standalone**) como um aplicativo nativo e manter acesso mesmo com conexão instável.

### Android (Google Chrome / Edge)
1. Acesse a URL da aplicação pelo navegador Chrome no smartphone.
2. Toque no botão **Instalar App** exibido na barra superior ou abra o menu do navegador (três pontos no canto superior direito).
3. Selecione **Adicionar à tela inicial** / **Instalar aplicativo** e confirme.

### iOS (iPhone / iPad via Safari)
1. Abra a URL da aplicação exclusivamente no navegador **Safari**.
2. Toque no botão **Compartilhar** na barra inferior.
3. Role as opções e selecione **Adicionar à Tela de Início**.
4. Confirme tocando em **Adicionar** no canto superior direito.

---

## Licença e Autoria

Distribuído sob a licença **Apache-2.0**.  
Desenvolvido por [@xampsdev](https://github.com/xampsdev) para portfólio e operação de creches e daycares caninos — **CrecheCanina - Presença (Paraíso das Patas)**.
