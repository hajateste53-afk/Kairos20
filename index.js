/*
 * Kairós — Servidor de WhatsApp (Baileys 7) — v6.19.0
 * ------------------------------------------------------------------
 * v6.19.0 — SOMENTE CÓDIGO: O QR CODE SAIU DO CAMINHO.
 *   • este servidor NÃO gera mais QR Code. O aviso de QR do WhatsApp continua
 *     existindo por dentro, mas só é usado como SINAL de que a conexão
 *     terminou a apresentação — é nele que o código de 8 dígitos é pedido;
 *   • o campo qr do status é sempre null, o status "waiting_qr" não existe
 *     mais e não há renovação de QR em laço (era esse laço que disputava com
 *     o pedido do código e deixava o pareamento sem efeito);
 *   • /api/connect passou a exigir o número e trabalha igual ao /api/pairing:
 *     não existe mais caminho que abra conexão sem ser por código;
 *   • quando não há sessão salva e nenhum número informado, o servidor para
 *     em vez de ficar abrindo sessões pelas costas do painel;
 *   • "Reconectar do zero" apaga a sessão e NÃO abre conexão: o próximo passo
 *     é o painel pedir um código.
 * ------------------------------------------------------------------
 * v6.18.0 — O CÓDIGO AGORA É PEDIDO NO PONTO CERTO (FONTE: DOC OFICIAL):
 *   • a documentação oficial da biblioteca (baileys.wiki/authentication/
 *     pairing-code) manda pedir o código NO PRIMEIRO AVISO DE QR — esse é o
 *     sinal de que o socket terminou a apresentação com o WhatsApp. A v6.17.0
 *     pedia 0,7s depois de criar o socket, ou seja, ANTES desse sinal: nesse
 *     estado o WhatsApp derruba a conexão (428/408) e o celular responde
 *     exatamente "Não foi possível conectar o dispositivo". Era essa a causa;
 *   • o pedido voltou para o primeiro QR, feito UMA única vez por socket;
 *   • se em 12s não houver sinal de QR, o servidor tenta uma vez como rede de
 *     segurança (e para, para não repetir o pedido e cancelar o código vivo);
 *   • a biblioteca passou para a 7.0.1 → 7.1.0, que traz a correção do
 *     pareamento (PR #2559) e a negociação viva da versão do WhatsApp Web;
 *   • a assinatura de navegador no modo pareamento passou a ser a do exemplo
 *     oficial (Ubuntu/Chrome), que é a que o WhatsApp aceita vincular;
 *   • o código passou a valer 120 segundos na tela, para dar tempo de digitar;
 *   • nada mais é pedido depois do código na tela: um segundo pedido no mesmo
 *     socket CANCELA o código anterior e o celular recusa o pareamento.
 * ------------------------------------------------------------------
 * v6.17.0 — "NÃO FOI POSSÍVEL CONECTAR O DISPOSITIVO" NUNCA MAIS:
 *   • esse aviso no celular aparecia porque o código de 8 dígitos era pedido
 *     DEPOIS de o QR Code já ter sido emitido. A própria requestPairingCode()
 *     da biblioteca espera o primeiro aviso de QR por dentro; pedindo depois,
 *     ela ficava esperando o PRÓXIMO QR e enviava o pedido num ponto em que o
 *     WhatsApp recusa o pareamento;
 *   • agora o pedido sai IMEDIATAMENTE após criar o socket (é exatamente o que
 *     a documentação da biblioteca manda) — antes de qualquer QR;
 *   • um socket só pode pedir UM código. Cada novo pedido cancela o anterior,
 *     e era isso que deixava na tela um código já morto;
 *   • "Gerar novo código" agora recria a sessão do zero e pede um código
 *     limpo (antes reaproveitava a mesma conexão e invalidava o código vivo);
 *   • a validade do código caiu para 60 segundos, com aviso claro no painel;
 *   • a vigia de 1,2s que tentava pedir o código no meio da conexão saiu do
 *     caminho (era ela que provocava o segundo pedido).
 * ------------------------------------------------------------------
 * v6.16.0 — O ERRO 405 (CONNECTION FAILURE) NUNCA MAIS SE REPETE IGUAL:
 *   • o "código 405" que aparecia no pareamento não vinha do painel nem do
 *     número digitado: é o WhatsApp recusando a versão do WhatsApp Web que o
 *     servidor anunciava. A biblioteca 7.0.0-rc14 já estava desatualizada e,
 *     quando a consulta da versão estourava o prazo, o servidor seguia com uma
 *     versão antiga interna — o WhatsApp abria e FECHAVA a conexão na hora;
 *   • a biblioteca passou para a 7.0.1 e a versão do WhatsApp Web agora é
 *     resolvida por 3 caminhos (variável WPP_WA_VERSION, consulta da
 *     biblioteca com 2 tentativas e consulta direta ao WhatsApp), com 12s de
 *     prazo cada;
 *   • quando chega 405, o servidor troca a assinatura do navegador, busca a
 *     versão de novo e reconecta sozinho até 3 vezes, em vez de repetir o
 *     mesmo erro e devolver a mesma frase ao painel;
 *   • o diagnóstico mostra a versão usada, de onde ela veio e quantas
 *     tentativas de 405 já houve — dá para provar o que aconteceu.
 * v6.15.0 — O MOTIVO REAL DO PARECAMENTO AGORA APARECE:
 *   • o painel reiniciava a sessão do servidor entre uma tentativa e outra
 *     (/api/reset). Isso abria uma segunda conexão com o WhatsApp, o
 *     WhatsApp fechava as duas (uma cancela a outra) e o código nunca
 *     chegava — aparecia como "a sessão de pareamento caiu";
 *   • agora, se o número é o mesmo e a conexão está viva, o servidor
 *     reaproveita essa conexão e apenas pede o código de novo;
 *   • quando o pedido falha, o fechamento do socket é marcado como
 *     intencional, então o motivo real não é mais sobrescrito por um
 *     aviso genérico;
 *   • o status e o diagnóstico mostram o código e o motivo do último
 *     fechamento da conexão, e a versão do WhatsApp Web usada;
 *   • a consulta da versão do WhatsApp Web ganhou 15 segundos (com 6s em
 *     hospedagem acordando ela estourava, o servidor seguia com uma versão
 *     antiga e o WhatsApp abria e fechava a conexão na hora, sem QR nem
 *     código — era o laço de "O QR Code expirou").
 * v6.14.0 — O CÓDIGO NUNCA MAIS FICA “CARREGANDO”:
 *   • a rota /api/pairing respondia só depois de esperar até 40s pelo
 *     código. O painel ficava girando todo esse tempo e, se a hospedagem
 *     estava acordando, parecia que o código nunca ia sair;
 *   • agora a rota responde em menos de 1 segundo ("pedido recebido") e o
 *     código é pedido ao WhatsApp em segundo plano. O painel acompanha
 *     pelo /api/status e mostra os 8 dígitos no instante em que chegam;
 *   • o pedido do código não é mais abortado em 20s. Era isso que jogava
 *     fora um código que o WhatsApp devolvia em 25-30s em hospedagem lenta;
 *   • se a conexão cair antes do código, o servidor refaz a sessão e pede
 *     de novo sozinho, até 3 vezes, sem você clicar.
 * v6.13.0 — O PEDIDO DO CÓDIGO NÃO FICA MAIS “SEM RESPOSTA”:
 *   • o aviso “O WhatsApp não devolveu o código em 25 segundos” aparecia
 *     porque o painel desistia em 25s enquanto o servidor ainda estava
 *     abrindo a conexão — o código nem tinha sido pedido;
 *   • agora o servidor vigia a conexão a cada 1,2s (por até 35s) e pede o
 *     código no primeiro instante em que o WhatsApp Web abre, sem depender
 *     do aviso de QR Code;
 *   • a espera subiu para 40s e o intermediário agora aguarda 55s, o que
 *     cobre a hospedagem acordando (primeira conexão do dia);
 *   • se o primeiro pedido falhar por conexão fechada, o servidor refaz a
 *     sessão e tenta UMA vez sozinho, sem você clicar de novo;
 *   • quando nada responde, a mensagem diz o que realmente aconteceu.
 * v6.12.0 — O CÓDIGO DE PAREAMENTO AGORA É PEDIDO NA HORA CERTA:
 *   • era esta a causa do aviso "O WhatsApp não respondeu ao pedido do
 *     código" em TODA tentativa: o pedido do código era feito no instante em
 *     que o socket era criado, antes de a conexão com o WhatsApp Web abrir.
 *     Nesse estado a própria biblioteca recusa o pedido ("Connection Closed"),
 *     então o código nunca existia;
 *   • agora o pedido sai no primeiro aviso de conexão pronto (o mesmo sinal
 *     que libera o QR Code) — que é quando o WhatsApp aceita devolver os
 *     8 dígitos;
 *   • o tempo de espera do código caiu de 45s para 15s: se o WhatsApp não
 *     responder, o painel recebe o motivo logo, em vez de girar;
 *   • a rota /api/pairing devolve o erro na hora em que ele aparece, sem
 *     esperar 30 segundos por um código que já falhou.
 * v6.11.0 — O CÓDIGO DE PAREAMENTO NUNCA MAIS É CANCELADO:
 *   • ao digitar o código o celular podia responder "Não foi possível
 *     conectar o dispositivo". A causa estava aqui: o servidor pedia o código
 *     num laço de até 6 tentativas e CADA NOVO PEDIDO CANCELA O ANTERIOR.
 *     Quando o primeiro pedido demorava (Render acordando), o laço pedia de
 *     novo e o painel acabava mostrando um código já morto;
 *   • agora o código é pedido UMA única vez por tentativa. Se der errado, o
 *     painel avisa em português e o próximo código é sempre limpo;
 *   • se a sessão de pareamento cair antes da confirmação do celular, o
 *     código é invalidado de propósito e o painel pede um novo — antes ficava
 *     um código morto na tela;
 *   • credenciais "meio registradas" (de um pareamento que não terminou) não
 *     são mais guardadas no Backend: eram elas que voltavam em cada subida e
 *     impediam o celular de confirmar;
 *   • o painel mostra a validade do código e o botão para gerar outro.
 * v6.10.0 — CONECTAR DIGITANDO UM CÓDIGO (SEM CÂMERA, SEM QR):
 *   • nova rota /api/pairing: o painel informa o NÚMERO do WhatsApp da
 *     empresa e o servidor devolve um CÓDIGO de 8 dígitos para digitar no
 *     celular (WhatsApp → Dispositivos conectados → Conectar dispositivo →
 *     "Conectar com número de telefone");
 *   • esse caminho não depende de câmera nem do tempo de validade do QR, que
 *     era justamente onde a conexão travava;
 *   • ao pedir o código, a sessão anterior é limpa de propósito (pareamento
 *     sempre começa do zero), evitando o erro "já registrado";
 *   • se o WhatsApp não devolver o código em 30 segundos, a rota responde o
 *     motivo real em português, em vez de deixar o painel girando;
 *   • no modo pareamento o servidor não fica recriando socket esperando QR
 *     (era isso que matava a conexão no meio do pareamento).
 * v6.9.1 — A CONEXÃO NUNCA MAIS FICA "CONNECTING" PARA SEMPRE:
 *   • era essa a causa do painel mostrar "O QR Code expirou" sem nunca mais
 *     gerar um código novo: em algumas subidas o servidor ficava preso no
 *     primeiro passo (baixar a versão do WhatsApp Web) e NÃO criava socket,
 *     nem QR, nem erro — e a partir daí ignorava todo pedido de conexão;
 *   • agora o download da versão tem tempo limite: se demorar, o servidor
 *     segue com a versão que já conhece e emite o QR normalmente;
 *   • se a conexão anterior ficou presa por mais de 45 segundos, um novo
 *     pedido de conexão a descarta e recomeça — em vez de responder
 *     "já em andamento" e deixar tudo parado;
 *   • ao desistir de uma tentativa, o status volta para "desconectado"
 *     (antes ficava em "connecting" e travava a renovação do código).
 * v6.9.0 — O QR CODE NUNCA MAIS PARA DE RENOVAR:
 *   • antes, depois de 3 renovações o servidor parava e o painel ficava
 *     preso em "O QR Code expirou. Clique em Conectar WhatsApp", sem fim;
 *   • agora ele renova sozinho indefinidamente enquanto a conexão estiver
 *     sendo tentada: sempre existe um código válido na tela para escanear;
 *   • a restauração da sessão do Backend acontece UMA vez por subida, em vez
 *     de a cada tentativa — isso tirou uma espera de rede do caminho do QR;
 *   • o status informa o horário em que o QR foi gerado (qr_em).
 * v6.7.0 — IA NÃO ATRAPALHA O ATENDENTE E SEMPRE VOLTA QUANDO CHAMADA:
 *   • as mensagens que o atendente manda pelo CELULAR agora entram no
 *     histórico do painel (antes eram descartadas) — elas aparecem como
 *     "humano" e é o horário delas que controla a IA;
 *   • enquanto uma pessoa falou com o cliente há menos de 2 horas, a IA
 *     fica em silêncio. Exemplo: o atendente escreveu 17h40, o cliente
 *     respondeu 18h00 — a IA só volta a falar às 19h40, sozinha;
 *   • o botão "Voltar para IA" do painel agora realmente faz a IA
 *     continuar: ela responde a mensagem que ficou pendente do cliente,
 *     sem precisar esperar ele escrever de novo;
 *   • se não houver nada pendente (a última mensagem já foi nossa), a IA
 *     não manda mensagem solta.
 * v6.6.1 — NOVO FORMATO DO AVISO DE TRANSFERÊNCIA:
 *   • o aviso enviado ao responsável (11917892165) ficou assim:
 *
 *       🔔 SOLICITAÇÃO DE ATENDIMENTO Mateus
 *
 *       👤 Cliente: Kelly Reis Galvão
 *       📱 WhatsApp: (11) 97779-9700
 *
 *       Gratidão pela Loja Kairós crescer cada dia mais obrigado meu Deus 🙏
 *
 *   • o nome do atendente no título é fixo (Mateus) e pode ser trocado
 *     na hospedagem pela variável WPP_ATENDENTE_NOME;
 *   • saíram as linhas internas (número cru e "A IA ficou em silêncio por
 *     12 horas"), que só poluíam o aviso no celular.
 * v6.6.0 — RESPOSTA COM TEMPO HUMANO (1 A 5 SEGUNDOS):
 *   • a IA de atendimento não responde mais instantaneamente nem sempre
 *     no mesmo ritmo — esse padrão é o que o WhatsApp identifica como robô
 *     e pode levar a banimento;
 *   • cada resposta espera um tempo ALEATÓRIO entre 1 e 5 segundos
 *     (ex.: 1s, depois 4s, depois 2s, depois 5s...), como uma pessoa
 *     digitando. Nunca responde na hora e nunca passa de 5 segundos;
 *   • quando a mesma resposta tem duas mensagens (o roteiro pede, por
 *     exemplo, a mensagem do boleto e depois a de transferência), a pausa
 *     entre elas também fica dentro do limite (1 a 3 segundos).
 * v6.5.0 — AVISO DE TRANSFERÊNCIA E BLOQUEIO DE 12 HORAS:
 *   • as marcas técnicas ([[HUMANO]], [[QUEBRA]] e afins) nunca mais
 *     chegam ao cliente: são removidas também aqui, como rede de
 *     segurança, mesmo que a IA escreva a marca em minúsculas;
 *   • quando a conversa é transferida para um atendente, o responsável
 *     recebe na hora um aviso no WhatsApp com o NOME e o NÚMERO da
 *     pessoa que está esperando;
 *   • depois de transferir, a IA fica em silêncio por 12 horas
 *     (padrão) antes de voltar a responder sozinha.
 * v6.4.0 — DUAS MENSAGENS SEPARADAS QUANDO O ROTEIRO PEDE:
 *   • a IA de atendimento agora pode devolver mais de uma mensagem
 *     (por exemplo: a mensagem sobre salvar o contato e, logo depois, a
 *     de transferência para atendente humano);
 *   • cada uma sai como uma mensagem própria no WhatsApp, com uma pequena
 *     pausa entre elas, como uma pessoa digitando;
 *   • quando a IA transfere, a conversa fica em atendimento humano e a IA
 *     fica bloqueada pelos minutos configurados no painel (padrão: 60);
 *     se ninguém assumir, ela volta a responder sozinha depois do prazo.
 * v6.3.0 — IA DE ATENDIMENTO (SEGUNDA IA, SEPARADA DA COBRANÇA):
 *   • o servidor agora tem DUAS inteligências independentes:
 *       - COBRANÇA (a de sempre): pré-cobrança, confirmação de pagamento,
 *         aviso ao administrador e versículo. Não mudou nada nela;
 *       - ATENDIMENTO (nova): conversa com o cliente pelo WhatsApp usando
 *         a API da Anthropic (Claude), com o prompt definido no painel.
 *   • a IA de atendimento só responde quando a conversa está em modo IA.
 *     No instante em que um atendente assume no painel (aba Conversas),
 *     o servidor para de responder sozinho;
 *   • quando a própria IA entende que precisa de uma pessoa, ela transfere
 *     a conversa e o painel mostra "Atendimento humano";
 *   • se a chave da IA ainda não foi configurada, nada quebra: a mensagem
 *     do cliente continua sendo registrada e o painel avisa o motivo.
 * v6.2.0 — VERSÍCULO DEPOIS DA CONFIRMAÇÃO DE PAGAMENTO:
 *   • quando o cliente paga, ele recebe a confirmação e, logo em seguida,
 *     uma SEGUNDA mensagem com um versículo sorteado ao acaso;
 *   • o liga/desliga e a lista de versículos ficam no painel
 *     (aba Confirmação → Versículo após o pagamento);
 *   • se o envio do versículo falhar, a confirmação continua valendo:
 *     o versículo tem tratamento de erro próprio, sem perder a baixa.
 * v6.1.2 — CORREÇÃO DO 404 NO RENDER ("Servidor não encontrado" no painel):
 *   • o Render roteia apenas a porta que ele injeta em PORT. O servidor
 *     escutava também em 3000/3001/8080 por causa de Fly/Railway, e isso
 *     fazia o Render detectar "new open ports" e passar a responder 404 em
 *     todas as rotas — inclusive /api/health → o QR nunca era pedido;
 *   • agora, quando roda no Render, escuta SÓ na porta do Render;
 *   • o log mostra as portas em uso na subida, para conferir em 5 segundos.
 * v6.1.1 — O LOG AGORA PROVA ONDE O PEDIDO PARA:
 *   • cada clique em "Conectar WhatsApp" grava uma linha no log do Render
 *     (antes o log ficava mudo e não dava para saber se o site chegou até
 *     o servidor ou se o pedido morreu no caminho);
 *   • cada QR emitido pelo WhatsApp também é registrado;
 *   • chave de acesso errada e rota inexistente passam a ser registradas,
 *     em vez de falhar em silêncio;
 *   • o painel mostra "Último pedido do painel" — se esse horário não muda
 *     ao clicar em Conectar, o problema é o caminho site → Render, não o QR.
 * v6.1.0 — QR CODE NUNCA MAIS FICA "CARREGANDO" PARA SEMPRE:
 *   • /api/connect agora espera até 15s pelo primeiro QR e devolve o motivo
 *     real da falha — o painel mostra "o servidor respondeu: <erro>" em vez
 *     de um spinner eterno;
 *   • se o socket ficar em "connecting" por 20s sem emitir QR (rede do
 *     container acordando, versão do WhatsApp Web sendo baixada), o socket
 *     é recriado automaticamente até 2 vezes, sem você clicar de novo;
 *   • o QR expirado volta o servidor para "desconectado" com a mensagem
 *     clara, permitindo gerar um novo na hora;
 *   • assinatura de navegador fixa (evita rejeição do WhatsApp em algumas
 *     subidas) e endpoint /api/diagnostico liberado no painel.
 * v6.0.0 — NENHUM AVISO É MAIS PERDIDO:
 *   • a marca de "já rodei hoje" passou a ser gravada só DEPOIS que a
 *     varredura termina. Antes ela era gravada antes de enviar: se o
 *     WhatsApp estivesse reconectando às 07:00, o dia inteiro era perdido
 *     e ninguém recebia os avisos de 5 dias / 2 dias / no dia;
 *   • a checagem agora roda a cada 10 minutos: se o turno das 07:00 falhou,
 *     ele é refeito 07:10, 07:20... até sair. O mesmo vale às 16:00;
 *   • reservas presas em "enviando" (queda no meio de um envio) são
 *     liberadas automaticamente pelo agente — a etapa volta a ser enviada;
 *   • o log agora mostra quantas parcelas ficaram sem aviso por não ter
 *     cliente/WhatsApp cadastrado.
 * v5.9.0 — INTERVALO HUMANO NA PRÉ-COBRANÇA:
 *   • os clientes não recebem mais tudo de uma vez;
 *   • entre um cliente e o próximo o servidor espera um tempo ALEATÓRIO
 *     de 5 a 20 segundos (ex.: 5s, depois 9s, depois 17s, depois 6s...);
 *   • envio em série, um por um, com no máximo 20 segundos de espera —
 *     assim a fila parece digitação humana e não dispara bloqueio do WhatsApp.
 * v5.8.0 — PRÉ-COBRANÇA AUTOMÁTICA:
 *   • avisos antes do vencimento e no dia, só para parcelas EM ABERTO;
 *   • 07:00 → 5 dias antes, 2 dias antes e no dia do vencimento;
 *   • 16:00 → segundo aviso do dia do vencimento;
 *   • o lembrete antigo das 11:00 foi DESATIVADO (a pré-cobrança assumiu).
 * v5.7.0 — AVISO DE PAGAMENTO PARA O ADMINISTRADOR:
 *   • quando uma parcela é confirmada, o cliente recebe a confirmação e o
 *     administrador recebe um aviso "cliente X pagou a parcela Y no valor Z";
 *   • o número do aviso, o texto e o liga/desliga ficam no painel
 *     (aba Confirmação → Aviso para o administrador).
 * v5.6.0 — MODO SOMENTE CONFIRMAÇÃO DE PAGAMENTO:
 *   • o servidor NÃO responde mais nenhuma mensagem de cliente;
 *   • mensagens recebidas são só registradas no painel;
 *   • as mensagens automáticas são: confirmação de pagamento (cliente),
 *     aviso de pagamento (administrador) e pré-cobrança de vencimento.
 * v5.5.0 — Correção do balão "Aguardando mensagem" no celular do cliente:
 *   • motor atualizado de Baileys 6.7.x para 7.0.0 (tratamento correto de LID);
 *   • envio sempre pelo número (@s.whatsapp.net), nunca por @lid;
 *   • conversas que chegam em @lid são convertidas para o número real;
 *   • chaves de conversa antigas são renovadas na primeira subida.
 * Este processo precisa ficar LIGADO 24h: ele mantém a conexão com o
 * WhatsApp (WebSocket) e a sessão gravada em disco. Por isso ele roda em
 * um container sempre ativo (Railway, Render, VPS...), nunca em serverless.
 *
 * Responsabilidades:
 *   1. Manter a sessão do WhatsApp conectada (QR Code ou sessão salva).
 *   2. Receber mensagens dos clientes, registrá-las e acionar a IA de
 *      atendimento (quando a conversa está em modo IA).
 *   3. Enviar as mensagens escritas pelo atendente humano no painel.
 *   4. Enviar a confirmação de pagamento, o aviso ao administrador e a pré-cobrança.
 *
 * A sessão fica salva na pasta WPP_AUTH_DIR. Essa pasta PRECISA estar em um
 * volume persistente, senão a sessão é perdida a cada deploy/reinício.
 *
 * Variáveis de ambiente (v5.3.0 — NENHUMA é obrigatória):
 *   PORT                  porta HTTP (padrão 8080, injetada pela hospedagem)
 *   WPP_API_KEY           opcional (tem padrão que combina com o painel)
 *   WPP_AGENT_SECRET      opcional (tem padrão que combina com o wpp-agente)
 *   SUPABASE_URL          opcional (tem padrão apontando para o Backend)
 *   WPP_AUTH_DIR          opcional — a pasta da sessão é detectada sozinha
 *   WPP_PUBLIC_URL        opcional — a URL pública é detectada sozinha
 *   TZ                    America/Sao_Paulo (recomendado)
 *
 * IMPORTANTE (v5.3.0): este servidor NÃO usa a chave de serviço do Backend.
 * Ela não é exposta ao usuário. Todo acesso ao banco é feito pela função
 * wpp-agente, autenticada com a chave do agente. Resultado: nada de chave
 * secreta copiada para o painel da hospedagem, e permissão completa no banco.
 */

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const cron = require("node-cron");
const pino = require("pino");
// ── Baileys 7 (carregado sob demanda) ───────────────────────────────
// v5.5.0 — AQUI ESTAVA A CAUSA DO BALÃO "Aguardando mensagem" QUE NÃO SAÍA.
// A versão 6.7.x da biblioteca lida mal com o novo identificador LID do
// WhatsApp: quando o contato já foi migrado para essa identidade interna, o
// pacote sai cifrado com uma chave que o celular dele NÃO reconhece. A
// mensagem é aceita pelo servidor, o painel marca "enviado", e o aparelho do
// cliente fica travado no balão cinza com o relógio — para sempre.
// Como as correções consolidadas de LID só existem na linha 7.0.0, esta
// versão troca o motor. A v7 é um módulo ESM; para continuar em CommonJS
// (este arquivo usa require), carregamos com import() dinâmico.
let baileys = null;

async function carregarBaileys() {
  if (baileys) return baileys;
  const mod = await import("@whiskeysockets/baileys");
  const base = (mod && mod.default && mod.default.default) || mod.default || mod;
  const pegar = (nome, padrao) => base[nome] || mod[nome] || padrao;
  baileys = {
    makeWASocket: pegar("makeWASocket", null),
    useMultiFileAuthState: pegar("useMultiFileAuthState", null),
    makeCacheableSignalKeyStore: pegar("makeCacheableSignalKeyStore", null),
    fetchLatestBaileysVersion: pegar("fetchLatestBaileysVersion", null),
    Browsers: pegar("Browsers", {}),
  };
  return baileys;
}

// Códigos de desconexão do protocolo (não mudam entre versões da lib).
const LOGGED_OUT = 401;
const CONNECTION_REPLACED = 440;

const SERVER_VERSION = "6.19.0";
// Marco do realinhamento automático de chaves.
// Guardado no disco para rodar UMA vez por versão, não a cada reinício.
// v5.5.0: marco novo de propósito — assim a primeira subida desta versão já
// limpa as chaves de conversa que ficaram corrompidas pela 6.7.x.
const REALIGN_MARK = "crypto_v550";

// ───────────────────────────── Configuração ─────────────────────────────
// IMPORTANTE (causa nº1 de "deploy ok mas URL muda"):
// cada hospedagem faz a checagem de saúde numa porta. O Railway injeta PORT
// sozinho; o Fly, quando gera a configuração dele, usa 8080. Se o processo
// escutar em outra porta, a máquina é CRIADA mas nunca chega a "started" — e a
// URL responde "Request failed" para sempre (o log mostra servicecheck...-http-8080).
// Por isso o padrão é 8080, com escuta extra em 3000/3001 como rede de segurança.
const PORT = Number(process.env.PORT || 8080);
// REDE DE SEGURANÇA DE PORTAS (v5.1.2):
// O launcher web do Fly frequentemente gera um fly.toml com
// internal_port = 3000 (o padrão que ele usa para Node). Se o servidor
// escuta só em 8080/3001, quem atende é ninguém e o deploy termina com
// "Solicitação falhada" — mesmo com a máquina ligada e saudável.
// Escutando também na 3000, a checagem de saúde acerta em qualquer cenário.
// v6.1.2 — CAUSA DO 404 NO RENDER:
// o Render entrega a porta no env PORT e roteia SÓ para ela. Quando o processo
// escuta também em 3000/3001/8080, o Render detecta essas portas extras e avisa
// "Detected new open ports HTTP:3000, HTTP:3001, HTTP:8080"; a partir daí o
// endereço público passa a responder 404 em TUDO (o painel mostrava
// "Servidor não encontrado" e o QR nunca era pedido).
// No Render escutamos exclusivamente na porta informada por ele.
const NO_RENDER = !!(process.env.RENDER || process.env.RENDER_EXTERNAL_URL);
const FALLBACK_PORTS = NO_RENDER
  ? []
  : [8080, 3000, 3001].filter((p) => p !== PORT);
const API_KEY = process.env.WPP_API_KEY || "kairos_wpp_2026_7f3b9d2a";
const AGENT_SECRET = process.env.WPP_AGENT_SECRET || "kairos_ag_2026_2d8e5b1c";
const SUPABASE_URL = String(
  process.env.SUPABASE_URL || "https://het13a1zo93y9y95701f.helloreaddy.com/"
).replace(/\/+$/, "");
// v5.3.0 — Sem chave de serviço: a função wpp-agente faz o acesso ao banco.
// Assim o servidor tem permissão total sem você copiar nenhuma chave secreta.
const AGENT_URL = SUPABASE_URL + "/functions/v1/wpp-agente";
// v6.3.0 — IA de ATENDIMENTO (Claude). É uma função separada do agente de
// cobrança de propósito: se uma mudar, a outra continua exatamente igual.
const ATENDIMENTO_URL = SUPABASE_URL + "/functions/v1/atendimento-ia";

// ── Pasta da sessão: detectada sozinha (v5.2.0) ──────────────────────
// Antes essa pasta precisava ser digitada na mão (WPP_AUTH_DIR). Quando o
// caminho saía errado, a sessão era gravada na área temporária do container
// e o WhatsApp "desconectava sozinho" a cada reinício — era o erro mais
// comum de todos. Agora o servidor procura um disco montado e usa o
// primeiro que encontrar. WPP_AUTH_DIR continua funcionando se você quiser
// forçar um caminho específico.
function detectAuthDir() {
  const manual = String(process.env.WPP_AUTH_DIR || "").trim();
  if (manual) return { dir: manual, origem: "definida na variável WPP_AUTH_DIR" };
  const candidatos = [
    "/var/data",  // Render (disco criado pelo blueprint)
    "/data",      // Fly.io, Railway, EasyPanel, Docker com volume
    "/mnt/data",  // VPS com volume extra
    "/home/data", // alguns painéis
  ];
  for (const base of candidatos) {
    try {
      if (fs.existsSync(base) && fs.statSync(base).isDirectory()) {
        return { dir: path.join(base, "wpp-auth"), origem: "disco detectado em " + base };
      }
    } catch (e) {
      /* tenta o próximo */
    }
  }
  return { dir: "./wpp-auth", origem: "pasta local (NÃO persistente)" };
}

const AUTH_DETECT = detectAuthDir();
const AUTH_DIR = AUTH_DETECT.dir;

// Um diretório está em disco persistente quando pertence a um "device"
// diferente do diretório da aplicação — ou seja, é um volume montado.
// Isso evita o falso "está tudo bem" quando a pasta é temporária.
function isPersistentDir(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    return fs.statSync(dir).dev !== fs.statSync(process.cwd()).dev;
  } catch (e) {
    return false;
  }
}

const AUTH_PERSISTENT = isPersistentDir(AUTH_DIR);
const STATE_FILE = path.join(AUTH_DIR, "server-state.json");
const MAX_RECONNECT = 12;
const LOG_PREFIX = "[wpp]";
// v5.8.0 — a cobrança antiga das 11:00 foi desativada. Quem manda os
// lembretes agora é a PRÉ-COBRANÇA (07:00 e 16:00).
const HORA_COBRANCA = 11; // mantido apenas como referência do modo legado
const HORA_PRECOBRANCA_MANHA = 7; // 07:00 (Brasília)
const HORA_PRECOBRANCA_TARDE = 16; // 16:00 (Brasília)

const logger = pino({ level: "silent" });
const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));

// Nada pode derrubar o processo: a sessão do WhatsApp precisa ficar viva.
process.on("uncaughtException", (err) => {
  console.error(LOG_PREFIX, "uncaughtException:", err && err.message ? err.message : err);
});
process.on("unhandledRejection", (err) => {
  console.error(LOG_PREFIX, "unhandledRejection:", err && err.message ? err.message : err);
});

// ───────────────────────────── Estado global ─────────────────────────────
const runtime = {
  status: "disconnected", // disconnected | connecting | waiting_qr | connected
  qr: null,
  // v6.9.0 — quando o QR exibido foi gerado (o painel mostra a hora).
  qrEm: null,
  lastError: null,
  sock: null,
  me: null,
  starting: false,
  attempts: 0,
  manualStop: true,
  connectedAt: null,
  lastMessageAt: null,
  messagesReceived: 0,
  messagesSent: 0,
  reconnects: 0,
  humanSent: 0,
  // v6.1.0 — quantas vezes o socket já foi recriado por não emitir o QR.
  qrTentativas: 0,
  // v6.8.0 — quantas vezes o QR foi renovado sozinho depois de expirar.
  qrRenovacoes: 0,
  // v6.1.1 — quando o painel pediu conexão pela última vez. Se este campo
  // nunca é preenchido no painel, o pedido do site NÃO está chegando aqui.
  lastConnectAt: null,
  lastConnectOrigem: null,
  // v6.10.0 — PAREAMENTO POR NÚMERO (código de 8 dígitos em vez de QR Code).
  pairing: null,
  pairingEm: null,
  pairingExpiraEm: null,
  pairingErro: null,
  pairingPhone: null,
  pairingTentativas: 0,
  // v6.11.0 — controle do ÚNICO pedido de código por socket.
  pairingSocket: null,
  pairingSolicitando: false,
  // v6.15.0 — DIAGNÓSTICO DO FECHAMENTO: o painel passa a mostrar o código e
  // o motivo real quando a conexão cai, em vez de um aviso genérico.
  lastDisconnectCode: null,
  lastDisconnectMotivo: null,
  // v6.15.0 — marca que o socket foi fechado DE PROPÓSITO. Sem isso, o aviso
  // de fechamento sobrescrevia o motivo real do erro de pareamento.
  pairingAbortando: false,
  webVersion: null,
  // v6.16.0 — de onde veio a versão do WhatsApp Web (variável, biblioteca ou
  // consulta direta) e quantas vezes o WhatsApp respondeu 405. O servidor
  // troca a assinatura do navegador e tenta de novo em vez de repetir o erro.
  webVersionOrigem: null,
  browserModo: 0,
  erros405: 0,
};

const seenMessageIds = new Map(); // dedup de mensagens recebidas
const SEEN_TTL = 10 * 60 * 1000;

// ───────────── Cache das mensagens enviadas (v5.3.1) ─────────────
// POR QUE ISSO EXISTE — era o balão "Aguardando mensagem" no celular do cliente:
// quando o aparelho do cliente recebe uma mensagem e não consegue decifrar
// (a chave da sessão saiu de sincronia), o WhatsApp dele pede de volta o
// conteúdo original para quem enviou. Quem enviou PRECISA responder com a
// mensagem de verdade e assinada. Como antes a resposta era vazia, o cliente
// ficava eternamente no balão cinza com o relógio.
const sentMessages = new Map(); // id da mensagem -> { message, em }
const SENT_TTL = 30 * 60 * 1000; // 30 minutos
// v6.7.0 — guarda também o TEXTO do que saiu daqui. Serve para reconhecer o
// eco das mensagens que o próprio servidor enviou (IA, confirmações, fila do
// painel) e não confundi-las com uma resposta escrita pelo atendente.
const sentTexts = new Map(); // texto -> em
const SENT_TEXT_TTL = 10 * 60 * 1000; // 10 minutos

function rememberSent(id, message) {
  if (!id || !message) return;
  sentMessages.set(id, { message: message, em: Date.now() });
  try {
    const txt = String(extractText(message) || "").trim();
    if (txt) {
      const agoraTexto = Date.now();
      sentTexts.set(txt, agoraTexto);
      if (sentTexts.size > 200) {
        for (const [k, v] of sentTexts) {
          if (agoraTexto - v > SENT_TEXT_TTL) sentTexts.delete(k);
        }
      }
    }
  } catch (e) {
    /* texto é opcional */
  }
  if (sentMessages.size > 300) {
    const agora = Date.now();
    for (const [k, v] of sentMessages) {
      if (agora - v.em > SENT_TTL || sentMessages.size > 300) sentMessages.delete(k);
    }
  }
}

// O que este servidor já enviou não pode ser tratado como mensagem do atendente.
function foiEnviadoPorNos(id, texto) {
  if (id && getSentMessage(id)) return true;
  const t = String(texto || "").trim();
  if (!t) return false;
  const em = sentTexts.get(t);
  return !!(em && Date.now() - em < SENT_TEXT_TTL);
}

function getSentMessage(id) {
  const item = id ? sentMessages.get(id) : null;
  if (!item) return null;
  if (Date.now() - item.em > SENT_TTL) {
    sentMessages.delete(id);
    return null;
  }
  return item.message;
}

// Cache minúsculo usado para o contador de retentativas do Baileys.
// Sem ele, o mesmo pedido de reenvio pode entrar em loop.
function createTinyCache() {
  const data = new Map();
  return {
    get: (k) => {
      const item = data.get(k);
      if (!item) return undefined;
      if (item.exp && item.exp < Date.now()) {
        data.delete(k);
        return undefined;
      }
      return item.value;
    },
    set: (k, value, ttlSegundos) => {
      data.set(k, { value: value, exp: ttlSegundos ? Date.now() + ttlSegundos * 1000 : 0 });
    },
    del: (k) => {
      data.delete(k);
    },
    flushAll: () => data.clear(),
  };
}

function log(...args) {
  console.log(LOG_PREFIX, ...args);
}

function setError(message) {
  runtime.lastError = message ? String(message).slice(0, 400) : null;
}

// ───────────────────────────── Plataforma / URLs ─────────────────────────────
// Detecta a URL pública sem depender de uma hospedagem específica.
function detectPublicUrl() {
  const fromEnv = String(process.env.WPP_PUBLIC_URL || "").trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  if (process.env.FLY_APP_NAME) return "https://" + process.env.FLY_APP_NAME + ".fly.dev";
  if (process.env.RENDER_EXTERNAL_URL) return String(process.env.RENDER_EXTERNAL_URL).replace(/\/+$/, "");
  if (process.env.RAILWAY_PUBLIC_DOMAIN) return "https://" + process.env.RAILWAY_PUBLIC_DOMAIN;
  if (process.env.KOYEB_PUBLIC_DOMAIN) return "https://" + process.env.KOYEB_PUBLIC_DOMAIN;
  if (process.env.COOLIFY_URL) return String(process.env.COOLIFY_URL).replace(/\/+$/, "");
  return "";
}

function detectPlatform() {
  if (process.env.FLY_APP_NAME) return "fly.io";
  if (process.env.RENDER) return "render";
  if (process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_PUBLIC_DOMAIN) return "railway";
  if (process.env.KOYEB_PUBLIC_DOMAIN) return "koyeb";
  return "docker/vps";
}

const PUBLIC_URL = detectPublicUrl();
const PLATFORM = detectPlatform();

// ───────────────────────────── Estado persistido ─────────────────────────────
// Fica no volume, junto da sessão, para sobreviver a reinícios.
function readState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) || {};
  } catch (e) {
    return {};
  }
}

function writeState(patch) {
  try {
    const state = Object.assign({}, readState(), patch);
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
    return state;
  } catch (e) {
    console.error(LOG_PREFIX, "Não foi possível salvar o estado:", e.message);
    return null;
  }
}

// Data de hoje no horário de Brasília (YYYY-MM-DD).
function todayBRT() {
  try {
    return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
}

function minutesNowBRT() {
  try {
    const partes = new Date().toLocaleTimeString("en-GB", {
      timeZone: "America/Sao_Paulo",
      hour12: false,
    });
    const [h, m] = partes.split(":").map(Number);
    return h * 60 + m;
  } catch (e) {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }
}

// ───────────────────────────── Helpers gerais ─────────────────────────────
function normalizeNumber(phone) {
  let p = String(phone || "").replace(/\D/g, "");
  if (!p) return "";
  if (p.length <= 11) p = "55" + p;
  return p;
}

function withTimeout(promise, ms, label) {
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      reject(new Error((label || "Operação") + " excedeu o tempo limite"));
    }, ms);
    Promise.resolve(promise)
      .then((value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(err);
      });
  });
}

// ───────── v6.16.0 — VERSÃO DO WHATSAPP WEB (A CAUSA DO CÓDIGO 405) ─────────
// O erro 405 ("Connection Failure") que aparecia no pareamento NÃO é do painel
// e não tem relação com o número digitado: é o WhatsApp recusando o handshake
// porque a versão do WhatsApp Web anunciada pelo servidor não é mais aceita.
// A biblioteca 7.0.0-rc14 estava desatualizada e, quando a consulta da versão
// estourava o prazo, o servidor seguia com uma versão antiga interna — o
// WhatsApp abria e FECHAVA a conexão na hora, sem QR Code e sem código.
// Agora a versão é resolvida em ordem, com 12s de prazo e nova tentativa:
//   1. WPP_WA_VERSION (para fixar uma versão específica, se precisar);
//   2. fetchLatestBaileysVersion(), tentado 2 vezes;
//   3. consulta direta ao endereço oficial de atualização do WhatsApp Web;
//   4. a versão interna da biblioteca, com o motivo registrado no diagnóstico.
const WA_VERSION_ENV = String(process.env.WPP_WA_VERSION || "").trim();

function parseVersaoWhatsapp(raw) {
  const numeros = String(raw || "")
    .replace(/[\[\]\s]/g, "")
    .split(/[.,]/)
    .map((n) => parseInt(n, 10))
    .filter((n) => Number.isFinite(n) && n >= 0);
  if (numeros.length < 3) return null;
  return [numeros[0], numeros[1], numeros[2]];
}

function esperar(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function resolverVersaoWhatsapp(lib) {
  const fixa = parseVersaoWhatsapp(WA_VERSION_ENV);
  if (fixa) {
    runtime.webVersionOrigem = "fixada em WPP_WA_VERSION";
    return fixa;
  }
  if (lib && lib.fetchLatestBaileysVersion) {
    for (let tentativa = 1; tentativa <= 2; tentativa += 1) {
      try {
        const latest = await withTimeout(
          lib.fetchLatestBaileysVersion(),
          12000,
          "Versão do WhatsApp Web"
        );
        const versao = latest && latest.version;
        if (Array.isArray(versao) && versao.length >= 3) {
          runtime.webVersionOrigem = "consulta à biblioteca";
          return versao;
        }
      } catch (e) {
        log(
          "Consulta da versão do WhatsApp Web falhou (tentativa " + tentativa + "):",
          e.message
        );
      }
      await esperar(800);
    }
  }
  try {
    const res = await withTimeout(
      fetch("https://web.whatsapp.com/check-update?version=1&platform=web", {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        },
      }),
      12000,
      "Versão do WhatsApp Web (consulta direta)"
    );
    const texto = await res.text();
    const dados = JSON.parse(texto);
    const versao = parseVersaoWhatsapp(dados && (dados.currentVersion || dados.version));
    if (versao) {
      runtime.webVersionOrigem = "consulta direta ao WhatsApp";
      return versao;
    }
  } catch (e) {
    log("Consulta direta da versão do WhatsApp Web falhou:", e.message);
  }
  runtime.webVersionOrigem = "interna da biblioteca (as consultas falharam)";
  return undefined;
}

// Assinatura de navegador. O WhatsApp é sensível a ela: no pareamento por
// número usamos a de desktop, que é a que aceita devolver o código de 8
// dígitos. Quando chega 405, o servidor alterna para a outra assinatura e tenta
// de novo — antes ele insistia eternamente na mesma e o erro se repetia.
function assinaturaNavegador(lib, pareamento, modo) {
  const b = (lib && lib.Browsers) || {};
  if (pareamento) {
    if (modo === 1) {
      return b.windows ? b.windows("Chrome") : ["Windows", "Chrome", "110.0.5481.77"];
    }
    // v6.18.0 — assinatura do exemplo oficial da biblioteca. No modo pareamento
    // é ela que o WhatsApp aceita devolver os 8 dígitos.
    return b.ubuntu ? b.ubuntu("Chrome") : ["Ubuntu", "Chrome", "122.0.0.0"];
  }
  if (modo === 1) {
    return b.macOS ? b.macOS("Chrome") : ["Mac OS", "Chrome", "1.0.0"];
  }
  return b.ubuntu ? b.ubuntu("Chrome") : ["Ubuntu", "Chrome", "22.04.4"];
}

function formatCurrency(value) {
  return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDateBR(iso) {
  if (!iso) return "";
  const raw = String(iso).slice(0, 10);
  const d = new Date(raw + "T00:00:00");
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// Telefone legível para o aviso do administrador: (11) 99999-8888
function formatPhoneBR(phone) {
  const p = normalizeNumber(phone);
  const semPais = p.indexOf("55") === 0 && p.length > 11 ? p.slice(2) : p;
  if (semPais.length === 11) return semPais.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  if (semPais.length === 10) return semPais.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  return semPais || p;
}

function credsExist() {
  try {
    return fs.existsSync(path.join(AUTH_DIR, "creds.json"));
  } catch (e) {
    return false;
  }
}

function isRegistered() {
  try {
    return !!(runtime.sock && runtime.sock.authState && runtime.sock.authState.creds.registered);
  } catch (e) {
    return false;
  }
}

function clearAuthDir() {
  try {
    const state = readState();
    fs.rmSync(AUTH_DIR, { recursive: true, force: true });
    fs.mkdirSync(AUTH_DIR, { recursive: true });
    if (state.lastCobrancaDate) writeState({ lastCobrancaDate: state.lastCobrancaDate });
    return true;
  } catch (e) {
    console.error(LOG_PREFIX, "Falha ao limpar sessão:", e.message);
    return false;
  }
}

// ───────────── Backup da sessão no Backend (v6.8.0) ─────────────
// A hospedagem pode rodar SEM disco persistente. Nesse caso o creds.json
// desaparece a cada reinício e o WhatsApp pede QR Code de novo — foi
// exatamente o que deixou o atendimento sem responder. Agora a sessão
// inteira é guardada no Backend e restaurada na subida, sem depender de disco.
const SESSION_BACKUP_DEBOUNCE = 8000;
let sessionBackupTimer = null;
let sessionBackupEmCurso = false;
let sessionBackupInfo = { existe: false, em: null, ultimoErro: null };
// v6.9.0 — a restauração do Backend roda uma única vez por subida. Antes ela
// era refeita a cada nova tentativa de QR e colocava uma espera de rede (até
// 45s) no meio do caminho, atrasando a emissão do código.
let restaurarTentado = false;
// v6.9.1 — quando a tentativa de conexão atual começou. Serve para detectar
// e liberar uma conexão travada (a que deixava o status preso em "connecting").
let connectInicio = 0;
const CONNECT_TIMEOUT_MS = 45000;

function lerArquivosSessaoBase64() {
  const saida = {};
  try {
    if (!fs.existsSync(AUTH_DIR)) return saida;
    const nomes = fs
      .readdirSync(AUTH_DIR)
      .filter((f) => f.endsWith(".json"))
      // creds.json primeiro: é o vínculo do número. Se o tamanho estourar,
      // é ele que precisa estar no backup.
      .sort((a, b) => (a === "creds.json" ? -1 : b === "creds.json" ? 1 : a.localeCompare(b)))
      .slice(0, 400);
    let total = 0;
    for (const nome of nomes) {
      if (total > 3 * 1024 * 1024) break;
      try {
        const conteudo = fs.readFileSync(path.join(AUTH_DIR, nome));
        total += conteudo.length;
        saida[nome] = conteudo.toString("base64");
      } catch (e) {
        /* segue os outros */
      }
    }
  } catch (e) {
    console.error(LOG_PREFIX, "Falha ao ler a sessão para backup:", e.message);
  }
  return saida;
}

async function enviarSessaoAoBackend() {
  if (sessionBackupEmCurso) return;
  sessionBackupEmCurso = true;
  try {
    const arquivos = lerArquivosSessaoBase64();
    if (!arquivos["creds.json"]) return;
    const resp = await callAgent({ acao: "sessao_salvar", arquivos: arquivos });
    if (resp && resp.ok) {
      sessionBackupInfo = { existe: true, em: new Date().toISOString(), ultimoErro: null };
    } else {
      sessionBackupInfo.ultimoErro = (resp && resp.erro) || "falha ao salvar";
    }
  } catch (e) {
    sessionBackupInfo.ultimoErro = e.message;
  } finally {
    sessionBackupEmCurso = false;
  }
}

// Espera alguns segundos: o creds.update dispara várias vezes seguidas
// (a cada mensagem). Sem isso, cada mensagem faria uma gravação no Backend.
function agendarBackupSessao() {
  if (sessionBackupTimer) return;
  sessionBackupTimer = setTimeout(() => {
    sessionBackupTimer = null;
    enviarSessaoAoBackend().catch(() => {});
  }, SESSION_BACKUP_DEBOUNCE);
  if (sessionBackupTimer && sessionBackupTimer.unref) sessionBackupTimer.unref();
}

// Traz de volta a sessão guardada no Backend e grava na pasta local.
// Assim, mesmo com o servidor reiniciado, o número continua conectado.
async function restaurarSessaoDoBackend() {
  try {
    const resp = await callAgent({ acao: "sessao_ler" });
    const arquivos = resp && resp.ok ? resp.arquivos : null;
    if (!arquivos || !arquivos["creds.json"]) return false;
    if (!fs.existsSync(AUTH_DIR)) fs.mkdirSync(AUTH_DIR, { recursive: true });
    for (const nome of Object.keys(arquivos)) {
      const base64 = arquivos[nome];
      if (typeof base64 !== "string") continue;
      try {
        fs.writeFileSync(path.join(AUTH_DIR, nome), Buffer.from(base64, "base64"));
      } catch (e) {
        /* segue os outros */
      }
    }
    sessionBackupInfo = { existe: true, em: resp.atualizado_em || null, ultimoErro: null };
    log("Sessão restaurada do Backend. O número continua conectado, sem QR Code.");
    return true;
  } catch (e) {
    console.error(LOG_PREFIX, "Falha ao restaurar a sessão do Backend:", e.message);
    return false;
  }
}

// ───────────────────── Realinhamento das chaves de conversa (v5.4.0) ─────────────────────
// POR QUE ISSO EXISTE — era o balão "Aguardando mensagem" no celular do CLIENTE,
// mesmo com o servidor conectado e o painel dizendo "enviado":
// cada conversa guarda um arquivo session-*.json por aparelho do contato. Quando
// esse arquivo sai de sincronia (cliente trocou de celular, migração do número
// para LID, reinício no meio da troca de chaves, dois processos usando o mesmo
// disco), o servidor continua cifrando com uma chave que o celular do cliente
// NÃO reconhece. A mensagem sai, o cliente recebe o envelope, não consegue abrir,
// pede o conteúdo de volta... e nunca destrava: fica no balão cinza com o relógio.
//
// A cura é apagar SÓ esses arquivos de sessão de conversa. Eles são recriados na
// hora, no envio seguinte, por uma troca nova de chaves. O creds.json (que é o
// vínculo do número com o WhatsApp) NÃO é tocado — ou seja, não precisa escanear
// QR Code de novo e a conexão não cai.
function listarArquivosSessao() {
  try {
    return fs.readdirSync(AUTH_DIR).filter((f) => f.startsWith("session-") && f.endsWith(".json"));
  } catch (e) {
    return [];
  }
}

function limparSessoesDeConversa() {
  let removidos = 0;
  for (const arquivo of listarArquivosSessao()) {
    try {
      fs.rmSync(path.join(AUTH_DIR, arquivo), { force: true });
      removidos += 1;
    } catch (e) {
      /* segue tentando os outros */
    }
  }
  return removidos;
}

// Reinicia o socket mantendo a sessão do número: só as chaves de conversa somem.
async function realinharCriptografia() {
  if (!credsExist()) {
    return { ok: false, erro: "Não existe sessão salva para realinhar. Conecte o WhatsApp primeiro." };
  }
  runtime.manualStop = true;
  try {
    if (runtime.sock) runtime.sock.end(undefined);
  } catch (e) {
    /* ignora */
  }
  runtime.sock = null;
  runtime.status = "disconnected";
  runtime.qr = null;

  const removidos = limparSessoesDeConversa();
  writeState({
    realinhamento: REALIGN_MARK,
    lastRealinhamentoAt: new Date().toISOString(),
    lastRealinhamentoQtd: removidos,
  });

  // Dá um instante para o disco respirar antes de reler as credenciais.
  await new Promise((r) => setTimeout(r, 500));

  runtime.manualStop = false;
  await connect();
  log("Chaves de conversa realinhadas. Arquivos renovados: " + removidos);
  return { ok: true, sessoes: removidos };
}

// ───────────────────────────── Agente de IA ─────────────────────────────
async function callAgent(payload) {
  try {
    const res = await withTimeout(
      fetch(AGENT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": AGENT_SECRET },
        body: JSON.stringify(payload),
      }),
      45000,
      "Agente de IA"
    );
    const text = await res.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch (e) {
      console.error(LOG_PREFIX, "Resposta inválida do agente:", text.slice(0, 200));
      return null;
    }
  } catch (err) {
    console.error(LOG_PREFIX, "Falha ao chamar o agente:", err.message);
    return null;
  }
}

async function confirmMessageStatus(mensagemId, status, erro) {
  if (!mensagemId) return;
  await callAgent({
    acao: "confirmar_envio",
    mensagem_id: mensagemId,
    status: status,
    erro: erro || null,
  });
}

// ───────────────────── IA de atendimento (v6.3.0) ─────────────────────
// Chama a função atendimento-ia, que fala com a API da Anthropic (Claude).
async function callAtendimentoIA(payload) {
  try {
    const res = await withTimeout(
      fetch(ATENDIMENTO_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": AGENT_SECRET },
        body: JSON.stringify(payload),
      }),
      50000,
      "Atendimento IA"
    );
    const text = await res.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch (e) {
      console.error(LOG_PREFIX, "Resposta inválida da IA de atendimento:", text.slice(0, 200));
      return null;
    }
  } catch (err) {
    console.error(LOG_PREFIX, "Falha ao chamar a IA de atendimento:", err.message);
    return null;
  }
}

// v6.5.0 — LIMPEZA DAS MARCAS TÉCNICAS.
// A IA usa marcas invisíveis para avisar o sistema ([[HUMANO]] para
// transferir, [[QUEBRA]] para separar duas mensagens). Elas servem só para
// o sistema: o cliente nunca deve ver esse texto. Esta limpeza roda em
// todas as mensagens antes do envio, de maiúsculas a minúsculas, e funciona
// mesmo que a função do Backend deixe escapar alguma marca.
function limparMarcasTecnicas(texto) {
  return String(texto || "")
    .replace(/\[\[\s*(humano|transferir|transferir_humano|quebra)\s*\]\]/gi, "\n\n")
    .replace(/\[\s*humano\s*\]/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Número que recebe o aviso quando uma conversa vai para um atendente humano.
// Pode ser trocado na hospedagem pela variável WPP_ALERTA_TRANSFERENCIA.
const ALERTA_TRANSFERENCIA_PHONE =
  normalizeNumber(process.env.WPP_ALERTA_TRANSFERENCIA || "5511917892165") || "5511917892165";

// Nome de quem vai atender — aparece no título do aviso de transferência.
// Pode ser trocado na hospedagem pela variável WPP_ATENDENTE_NOME.
const ATENDENTE_NOME =
  String(process.env.WPP_ATENDENTE_NOME || "Mateus").trim() || "Mateus";

// Monta o aviso com o nome e o telefone de quem está esperando.
function buildAlertaTransferencia(resposta, phone) {
  const nome = String((resposta && resposta.cliente_nome) || "").trim();
  const numero = normalizeNumber((resposta && resposta.cliente_whatsapp) || phone);
  return (
    "🔔 SOLICITAÇÃO DE ATENDIMENTO " + ATENDENTE_NOME + "\n\n" +
    "👤 Cliente: " + (nome || "Não identificado") + "\n" +
    "📱 WhatsApp: " + formatPhoneBR(numero) + "\n\n" +
    "Gratidão pela Loja Kairós crescer cada dia mais obrigado meu Deus 🙏"
  );
}

// Envia o aviso para o responsável. Falha aqui não atrapalha o atendimento.
async function avisarTransferenciaHumana(resposta, phone) {
  try {
    const numero = normalizeNumber((resposta && resposta.cliente_whatsapp) || phone);
    const texto = buildAlertaTransferencia(resposta, phone);
    const resultado = await sendToPhone(ALERTA_TRANSFERENCIA_PHONE, texto);
    if (!resultado.ok) {
      console.error(LOG_PREFIX, "Aviso de transferência falhou:", resultado.error);
    } else {
      log("Aviso de transferência enviado ao responsável — cliente", formatPhoneBR(numero));
    }
    return resultado;
  } catch (err) {
    console.error(LOG_PREFIX, "Erro ao avisar a transferência:", err.message);
    return { ok: false, error: err.message };
  }
}

// Divide respostas longas em mensagens menores e naturais, cortando em
// parágrafos (nunca no meio de uma palavra).
function dividirTexto(texto, limite) {
  const max = limite || 900;
  const bruto = String(texto || "").trim();
  if (!bruto) return [];
  if (bruto.length <= max) return [bruto];

  const partes = [];
  let atual = "";
  for (const paragrafo of bruto.split(/\n{2,}/)) {
    const bloco = paragrafo.trim();
    if (!bloco) continue;
    if ((atual + "\n\n" + bloco).trim().length > max) {
      if (atual) partes.push(atual.trim());
      if (bloco.length > max) {
        let resto = bloco;
        while (resto.length > max) {
          const corte = resto.lastIndexOf(" ", max);
          const ponto = corte > max * 0.5 ? corte : max;
          partes.push(resto.slice(0, ponto).trim());
          resto = resto.slice(ponto).trim();
        }
        atual = resto;
      } else {
        atual = bloco;
      }
    } else {
      atual = atual ? atual + "\n\n" + bloco : bloco;
    }
  }
  if (atual.trim()) partes.push(atual.trim());
  return partes;
}

// Pede a resposta para a IA de atendimento e envia ao cliente.
// A função do backend já gravou a mensagem no histórico (aparece no painel).
async function responderComIA(phone, jid, conversaId) {
  if (runtime.status !== "connected" || !runtime.sock) return;
  if (!conversaId) return;

  const resposta = await callAtendimentoIA({
    acao: "responder",
    whatsapp: phone,
    conversa_id: conversaId,
  });

  if (!resposta) return;
  if (resposta.ok !== true || resposta.respondido !== true || !resposta.texto) {
    // v6.7.0 — o atendente está conversando com o cliente. A IA fica em
    // silêncio e volta sozinha quando o prazo terminar (a função do Backend
    // já agendou a retomada em ia_retomar_em).
    if (resposta.motivo === "humano_conversando") {
      const quando = resposta.liberar_em ? new Date(resposta.liberar_em) : null;
      log(
        "IA em espera:",
        formatPhoneBR(phone),
        "- o atendente falou com o cliente nas últimas 2 horas.",
        quando && !isNaN(quando.getTime())
          ? "Retoma às " + quando.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
          : ""
      );
    } else if (resposta.motivo && resposta.motivo !== "ia_desativada") {
      log("IA de atendimento não respondeu (", resposta.motivo, ")");
    }
    return;
  }

  // v6.4.0 — a IA pode devolver MAIS DE UMA mensagem (o roteiro pede, por
  // exemplo, a mensagem sobre salvar o contato e, logo depois, a de
  // transferência). Cada uma sai como uma mensagem separada no WhatsApp.
  // v6.5.0 — antes de dividir, todas as marcas técnicas são removidas.
  const base =
    Array.isArray(resposta.mensagens) && resposta.mensagens.length > 0
      ? resposta.mensagens
      : [resposta.texto];
  const partes = base
    .map((m) => limparMarcasTecnicas(m))
    .filter((m) => m.length > 0)
    .flatMap((m) => dividirTexto(m, 900));
  let enviouTudo = partes.length > 0;
  let erroEnvio = null;

  for (let i = 0; i < partes.length; i += 1) {
    const envio = await sendToJid(jid, partes[i]);
    if (!envio.ok) {
      enviouTudo = false;
      erroEnvio = envio.error || "Falha no envio";
      break;
    }
    if (i < partes.length - 1) {
      // v6.6.0 — pausa entre as mensagens da mesma resposta, também dentro
      // do limite de 5 segundos (1 a 3 segundos), para parecer digitação.
      await new Promise((r) => setTimeout(r, 1000 + Math.random() * 2000));
    }
  }

  await callAtendimentoIA({
    acao: "confirmar",
    mensagem_id: resposta.mensagem_id,
    status: enviouTudo ? "enviado" : "falhou",
    erro: erroEnvio,
  });

  if (enviouTudo) {
    log("IA de atendimento respondeu", formatPhoneBR(phone));
  } else {
    console.error(LOG_PREFIX, "IA de atendimento não conseguiu enviar:", erroEnvio);
  }

  // v6.5.0 — TRANSFERÊNCIA PARA ATENDENTE HUMANO:
  // o responsável recebe no WhatsApp o nome e o número de quem está
  // esperando. Sai uma única vez por transferência e não depende do
  // envio das mensagens ao cliente ter dado certo.
  if (resposta.transferir === true) {
    log("Conversa transferida para atendimento humano:", formatPhoneBR(phone));
    await avisarTransferenciaHumana(resposta, phone);
  }
}

// v6.7.0 — RETOMADA DA IA.
// Existem três situações em que a IA precisa voltar a falar sem que o cliente
// tenha mandado mensagem nova:
//   1. o atendente clicou em “Voltar para IA” no painel;
//   2. terminou a espera de 2 horas desde a última mensagem do atendente;
//   3. o cliente escreveu enquanto o atendente conversava e ficou sem resposta.
// A função do Backend grava a hora em ia_retomar_em; este ciclo busca o que
// já venceu e pede a resposta. Se ainda não for a hora, a própria função
// reagenda — então nada é enviado fora de hora.
let retomadaRunning = false;
async function processarRetomadas() {
  if (runtime.status !== "connected" || !runtime.sock || retomadaRunning) return;
  retomadaRunning = true;
  try {
    const fila = await callAgent({ acao: "retomadas" });
    const conversas = fila && Array.isArray(fila.conversas) ? fila.conversas : [];
    for (const c of conversas) {
      const phone = normalizeNumber(c && c.whatsapp);
      if (!phone) continue;
      const destino = await resolveJid(phone);
      await responderComIA(phone, destino.jid, Number(c.id));
      await new Promise((r) => setTimeout(r, 1500));
    }
  } catch (err) {
    console.error(LOG_PREFIX, "Erro ao retomar a IA:", err.message);
  } finally {
    retomadaRunning = false;
  }
}

// ───────────────────────────── Envio ─────────────────────────────
// v5.5.0 — Converte um endereço LID (identidade interna nova do WhatsApp)
// para o número de telefone real. Enviar para @lid direto é uma das causas do
// balão "Aguardando mensagem" no aparelho do cliente.
async function lidParaTelefone(lidJid) {
  const alvo = String(lidJid || "");
  if (!alvo.endsWith("@lid")) return alvo;
  try {
    const repo = runtime.sock && runtime.sock.signalRepository;
    const mapa = repo && repo.lidMapping;
    if (mapa && typeof mapa.getPNForLID === "function") {
      const pn = await withTimeout(mapa.getPNForLID(alvo), 5000, "Conversão do contato");
      if (pn) return String(pn).includes("@") ? String(pn) : String(pn) + "@s.whatsapp.net";
    }
  } catch (e) {
    /* segue sem conversão */
  }
  return "";
}

// v5.5.0 — SEMPRE devolvemos o endereço pelo número (@s.whatsapp.net).
// Na v6.7 o código preferia o identificador LID devolvido pela consulta, e
// era exatamente aí que a mensagem virava um envelope que o celular do
// cliente não conseguia abrir.
async function resolveJid(phone) {
  const numero = normalizeNumber(phone);
  const pn = numero + "@s.whatsapp.net";
  try {
    if (!runtime.sock || typeof runtime.sock.onWhatsApp !== "function") {
      return { jid: pn, existe: null };
    }
    const res = await withTimeout(runtime.sock.onWhatsApp(numero), 8000, "Consulta do número");
    if (!Array.isArray(res) || res.length === 0) return { jid: pn, existe: null };
    const found = res.find((item) => item && item.exists);
    if (found) return { jid: pn, existe: true };
    return { jid: pn, existe: false };
  } catch (e) {
    return { jid: pn, existe: null };
  }
}

async function sendToJid(jid, text, mensagemId) {
  if (!runtime.sock || runtime.status !== "connected") {
    await confirmMessageStatus(mensagemId, "falhou", "WhatsApp não conectado");
    return { ok: false, error: "WhatsApp não conectado" };
  }
  // Nunca envia para @lid: converte para o número real antes.
  let destino = jid;
  if (String(destino || "").endsWith("@lid")) {
    const pn = await lidParaTelefone(destino);
    if (pn) destino = pn;
  }
  try {
    try {
      await runtime.sock.sendPresenceUpdate("composing", destino);
    } catch (e) {
      /* presença é opcional */
    }
    const enviada = await withTimeout(runtime.sock.sendMessage(destino, { text: text }), 30000, "Envio");
    if (enviada && enviada.key && enviada.key.id) {
      rememberSent(enviada.key.id, enviada.message);
    }
    runtime.messagesSent += 1;
    await confirmMessageStatus(mensagemId, "enviado");
    return { ok: true };
  } catch (err) {
    await confirmMessageStatus(mensagemId, "falhou", err.message);
    return { ok: false, error: err.message };
  }
}

async function sendToPhone(phone, text) {
  const target = await resolveJid(phone);
  if (target.existe === false) return { ok: false, error: "Número não possui WhatsApp" };
  return sendToJid(target.jid, text);
}

// ───────────────────────────── Conexão ─────────────────────────────
async function onConnectionUpdate(update, origem) {
  const { connection, qr, lastDisconnect } = update;

  // v6.12.0 — eventos de um socket ANTIGO não podem mexer no estado atual.
  // Quando o painel pede um código novo, o socket anterior é fechado de
  // propósito. O aviso de fechamento dele chegava depois e derrubava a
  // tentativa nova (limpava o código e marcava erro). Agora, se quem avisa
  // não é mais o socket em uso, o aviso é ignorado.
  if (origem && origem !== runtime.sock) return;

  // v6.12.0 — MODO CÓDIGO: O PEDIDO SÓ SAI QUANDO A CONEXÃO ESTÁ PRONTA.
  // Antes o código era pedido no instante em que o socket era criado, antes de
  // a conexão com o WhatsApp Web abrir. Nesse estado a biblioteca recusa o
  // pedido ("Connection Closed") e o painel mostrava "O WhatsApp não respondeu
  // ao pedido do código" em todas as tentativas.
  // O primeiro aviso de QR é exatamente o sinal de que a conexão abriu: é aqui
  // (e somente aqui) que o WhatsApp aceita devolver o código de 8 dígitos.
  if (qr) {
    // v6.19.0 — AQUI NÃO SE EXIBE MAIS QR CODE.
    // O aviso de QR continua chegando do WhatsApp, mas ele é usado SOMENTE
    // como sinal de que o socket terminou a apresentação — o ponto em que o
    // WhatsApp aceita devolver o código de 8 dígitos. Nada é mostrado no
    // painel, nada de status "waiting_qr" e nada de renovação automática.
    runtime.qr = null;
    runtime.qrEm = null;
    if (runtime.pairingPhone) {
      runtime.status = "pairing";
      if (!isRegistered()) {
        gerarCodigoPareamento(origem, runtime.pairingPhone).catch(() => {});
      }
    } else if (!isRegistered()) {
      // Sem número informado não existe pareamento possível. Em vez de ficar
      // girando em ciclos de QR pelas costas do painel, a tentativa é encerrada
      // e o painel recebe a orientação certa.
      runtime.status = "disconnected";
      setError(
        'Nenhuma sessão salva neste servidor. No painel, toque em "Gerar código" — a conexão é feita digitando o código de 8 dígitos no celular.'
      );
      runtime.manualStop = true;
      try {
        if (runtime.sock === origem) origem.end(undefined);
      } catch (e) {
        /* ignora */
      }
    }
  }

  if (connection === "open") {
    runtime.status = "connected";
    runtime.qr = null;
    runtime.qrEm = null;
    runtime.qrTentativas = 0;
    // v6.10.0 — pareou: o código já cumpriu o papel dele.
    runtime.pairing = null;
    runtime.pairingEm = null;
    runtime.pairingExpiraEm = null;
    runtime.pairingErro = null;
    runtime.pairingPhone = null;
    runtime.pairingSocket = null;
    runtime.pairingSolicitando = false;
    runtime.pairingTentativas = 0;
    runtime.attempts = 0;
    // v6.16.0 — conectou: zera o contador de 405 e volta à assinatura padrão.
    runtime.erros405 = 0;
    runtime.connectedAt = Date.now();
    setError(null);
    const user = runtime.sock && runtime.sock.user;
    runtime.me = user ? { id: user.id || "", name: user.name || user.verifiedName || "" } : null;
    runtime.qrRenovacoes = 0;
    log("WhatsApp conectado", runtime.me ? "(" + runtime.me.id + ")" : "");
    // v6.8.0 — acabou de parear: guarda a sessão no Backend na hora.
    agendarBackupSessao();
    // Aproveita a conexão para recuperar a pré-cobrança do dia que tenha sido perdida.
    setTimeout(() => {
      checarPrecobrancasPendentes("reconexao");
    }, 15000);
  }

  if (connection === "close") {
    const code =
      lastDisconnect && lastDisconnect.error && lastDisconnect.error.output
        ? lastDisconnect.error.output.statusCode
        : null;
    runtime.status = "disconnected";
    runtime.qr = null;
    runtime.qrEm = null;
    runtime.me = null;
    runtime.lastDisconnectCode = code == null ? null : code;
    runtime.lastDisconnectMotivo =
      (lastDisconnect && lastDisconnect.error && lastDisconnect.error.message) || null;
    log("Conexão encerrada. Código:", code);

    // v6.16.0 — CÓDIGO 405 (CONNECTION FAILURE): TENTAR DE NOVO, DIFERENTE.
    // Este é o erro que aparecia no painel como "o WhatsApp fechou a conexão
    // com o código 405". Ele significa que o WhatsApp recusou a versão do
    // aplicativo anunciada pelo servidor — não é senha, número errado nem
    // bloqueio do celular. Antes o servidor repetia exatamente a mesma coisa e
    // o erro voltava igual. Agora ele troca a assinatura do navegador, busca a
    // versão de novo e reconecta sozinho, até 3 vezes.
    if (code === 405 && !runtime.manualStop && !runtime.pairingAbortando) {
      runtime.erros405 += 1;
      if (runtime.erros405 <= 3) {
        runtime.browserModo = runtime.browserModo === 1 ? 0 : 1;
        const alvoPareamento = runtime.pairingPhone;
        runtime.status = "connecting";
        setError(
          "O WhatsApp recusou esta versão de conexão (código 405). O servidor está buscando a versão atual e trocando a assinatura — tentando de novo automaticamente (" +
            runtime.erros405 +
            " de 3)."
        );
        log(
          "Código 405 recebido. Trocando a assinatura do navegador e buscando a versão atual do WhatsApp Web (tentativa " +
            runtime.erros405 +
            " de 3)."
        );
        setTimeout(() => {
          if (runtime.manualStop) return;
          connect(alvoPareamento ? { pairingPhone: alvoPareamento } : undefined).catch(() => {});
        }, 2500);
        return;
      }
    }

    if (code === LOGGED_OUT) {
      clearAuthDir();
      // A sessão morreu: o backup antigo não serve mais e não pode ser restaurado.
      callAgent({ acao: "sessao_apagar" }).catch(() => {});
      sessionBackupInfo = { existe: false, em: null, ultimoErro: null };
      runtime.qrRenovacoes = 0;
      setError('A sessão foi encerrada no celular. Toque em "Gerar código" e digite o novo código de 8 dígitos no aparelho.');
      return;
    }
    if (code === CONNECTION_REPLACED) {
      setError("Outra conexão assumiu este número do WhatsApp. Feche a outra sessão e conecte novamente.");
      return;
    }
    // v6.11.0 — A SESSÃO DE PAREAMENTO CAIU ANTES DA CONFIRMAÇÃO.
    // Quem recebe a confirmação do celular é o MESMO socket que pediu o
    // código. Se ele fecha antes, o código deixa de valer — e é exatamente aí
    // que o WhatsApp mostra "Não foi possível conectar o dispositivo".
    // Em vez de reconectar com credenciais pela metade, zeramos a tentativa.
    if (runtime.pairingPhone) {
      // v6.15.0 — NÃO APAGA O MOTIVO REAL.
      // Antes este trecho sobrescrevia o erro de pareamento com um aviso
      // genérico, então o painel nunca mostrava a causa verdadeira (tempo
      // limite, conexão fechada pelo WhatsApp, número já registrado...).
      const motivoReal = runtime.pairingErro;
      const fechouDeProposito = runtime.pairingAbortando;
      // v6.17.0 — O CELULAR CONFIRMOU E O WHATSAPP REINICIOU A CONEXÃO.
      // Quando o pareamento dá certo, o WhatsApp costuma fechar o socket para
      // abrir a sessão definitiva (código 515). Antes o servidor tratava isso
      // como "o código falhou" e nunca reconectava — o painel ficava em erro
      // mesmo com o número já pareado. Agora ele reconecta com a sessão salva.
      const jaPareado = isRegistered();
      runtime.pairingAbortando = false;
      runtime.pairing = null;
      runtime.pairingEm = null;
      runtime.pairingExpiraEm = null;
      runtime.pairingPhone = null;
      runtime.pairingSocket = null;
      runtime.pairingSolicitando = false;
      if (fechouDeProposito) return;
      if (jaPareado) {
        log("Celular confirmou o pareamento. Reconectando com a sessão salva...");
        runtime.manualStop = false;
        setError(null);
        setTimeout(() => {
          if (!runtime.manualStop) connect().catch(() => {});
        }, 1500);
        return;
      }
      runtime.pairingErro =
        motivoReal ||
        "A conexão com o WhatsApp fechou antes de devolver o código" +
          (code ? " (código " + code + ")" : "") +
          '. Toque em "Gerar código" para tentar de novo.';
      setError(runtime.pairingErro);
      return;
    }
    if (runtime.manualStop) return;

    // v6.8.0 — QR expirado sem leitura: em vez de parar e pedir clique, gera
    // um código novo sozinho (até 3 vezes). Era isso que travava a conexão.
    // v6.19.0 — SEM SESSÃO SALVA, NADA DE REABRIR CONEXÃO SOZINHO.
    // Antes daqui saía o laço de renovação de QR Code — era ele que ficava
    // girando e disputava com o pedido do código de pareamento. Agora o
    // servidor simplesmente para e espera o painel pedir um código.
    if (!credsExist()) {
      setError(
        'A conexão fechou e não existe sessão salva. Toque em "Gerar código" no painel para conectar digitando o código de 8 dígitos.'
      );
      return;
    }
    if (runtime.attempts >= MAX_RECONNECT) {
      setError("Não foi possível reconectar automaticamente. Clique em Conectar WhatsApp.");
      return;
    }

    runtime.attempts += 1;
    runtime.reconnects += 1;
    const delay = Math.min(3000 * runtime.attempts, 30000);
    log("Reconectando em " + Math.round(delay / 1000) + "s (tentativa " + runtime.attempts + ")");
    setTimeout(() => {
      if (!runtime.manualStop) connect();
    }, delay);
  }
}

function extractText(message) {
  if (!message) return "";
  if (typeof message.conversation === "string") return message.conversation;
  if (message.extendedTextMessage && message.extendedTextMessage.text) {
    return message.extendedTextMessage.text;
  }
  if (message.imageMessage && message.imageMessage.caption) return message.imageMessage.caption;
  if (message.videoMessage && message.videoMessage.caption) return message.videoMessage.caption;
  if (message.documentMessage && message.documentMessage.caption) return message.documentMessage.caption;
  if (message.buttonsResponseMessage && message.buttonsResponseMessage.selectedDisplayText) {
    return message.buttonsResponseMessage.selectedDisplayText;
  }
  if (message.listResponseMessage && message.listResponseMessage.title) {
    return message.listResponseMessage.title;
  }
  if (message.templateButtonReplyMessage && message.templateButtonReplyMessage.selectedDisplayText) {
    return message.templateButtonReplyMessage.selectedDisplayText;
  }
  if (message.ephemeralMessage && message.ephemeralMessage.message) {
    return extractText(message.ephemeralMessage.message);
  }
  if (message.viewOnceMessage && message.viewOnceMessage.message) {
    return extractText(message.viewOnceMessage.message);
  }
  if (message.viewOnceMessageV2 && message.viewOnceMessageV2.message) {
    return extractText(message.viewOnceMessageV2.message);
  }
  return "";
}

function cleanupSeen() {
  const now = Date.now();
  for (const [id, ts] of seenMessageIds) {
    if (now - ts > SEEN_TTL) seenMessageIds.delete(id);
  }
}

async function handleIncomingMessage(msg) {
  const key = msg.key || {};
  let jid = key.remoteJid || "";
  if (!jid) return;
  if (jid.endsWith("@g.us") || jid === "status@broadcast" || jid.endsWith("@broadcast")) return;

  // v6.7.0 — MENSAGENS QUE O ATENDENTE MANDA PELO CELULAR.
  // Antes eram descartadas (key.fromMe). Consequência: o painel não mostrava
  // o que o Mateus respondia e a IA não tinha como saber que ele estava
  // conversando com o cliente — por isso ela às vezes entrava no meio da
  // conversa. Agora cada mensagem dele entra no histórico como humana.
  // O que o PRÓPRIO servidor enviou (IA, confirmações, fila do painel) já
  // está no cache de enviados e é ignorado aqui.
  if (key.fromMe) {
    if (key.id && seenMessageIds.has(key.id)) return;
    if (key.id) seenMessageIds.set(key.id, Date.now());

    const altAtendente = String(key.remoteJidAlt || "");
    let jidAtendente = jid;
    if (jidAtendente.endsWith("@lid") && altAtendente.endsWith("@s.whatsapp.net")) {
      jidAtendente = altAtendente;
    }
    const phoneAtendente = String(jidAtendente).split("@")[0].split(":")[0].replace(/\D/g, "");
    const textoAtendente = String(extractText(msg.message) || "").trim();
    if (!phoneAtendente || !textoAtendente) return;
    if (foiEnviadoPorNos(key.id, textoAtendente)) return;

    await callAgent({
      acao: "mensagem_humana",
      whatsapp: phoneAtendente,
      mensagem: textoAtendente,
      mensagem_id: key.id || null,
    });
    return;
  }

  // v5.5.0 — Quando a conversa chega no formato LID (identidade interna nova
  // do WhatsApp), o número de telefone real vem em remoteJidAlt. Sem isso o
  // cadastro do cliente saía com um "número" inválido e a resposta era
  // enviada para um endereço que o celular dele não abre.
  if (jid.endsWith("@lid")) {
    const alt = String(key.remoteJidAlt || "");
    if (alt.endsWith("@s.whatsapp.net")) {
      jid = alt;
    } else {
      const pn = await lidParaTelefone(jid);
      if (pn) jid = pn;
    }
  }

  const phone = jid.split("@")[0].split(":")[0].replace(/\D/g, "");
  if (!phone) return;

  if (key.id) {
    if (seenMessageIds.has(key.id)) return;
    seenMessageIds.set(key.id, Date.now());
    if (seenMessageIds.size > 500) cleanupSeen();
  }

  const texto = String(extractText(msg.message) || "").trim();
  runtime.messagesReceived += 1;
  runtime.lastMessageAt = Date.now();

  // MODO v6.3.0 — DUAS IAs SEPARADAS.
  // 1) Registra a mensagem e recebe a conversa (agente de cobrança).
  // 2) Se a conversa está em modo IA, pede a resposta para a IA de atendimento.
  //    Se um atendente assumiu (atendimento = humano), nada é respondido.
  const registro = await callAgent({
    acao: "mensagem",
    whatsapp: phone,
    jid: jid,
    mensagem: texto || "(mensagem sem texto)",
    mensagem_id: key.id || null,
  });

  if (!registro || !registro.conversa_id) return;
  if (String(registro.atendimento || "") === "humano") return;

  // Áudio, figurinha e imagem sem legenda: não há texto para interpretar.
  if (!texto) {
    log("Mensagem sem texto recebida de", formatPhoneBR(phone), "- IA não respondeu.");
    return;
  }

  // v6.6.0 — TEMPO DE RESPOSTA HUMANO (1 a 5 segundos).
  // Antes a IA respondia rápido demais e sempre no mesmo ritmo, o que é
  // justamente o padrão que o WhatsApp identifica como robô e pode gerar
  // bloqueio. Agora cada resposta espera um tempo ALEATÓRIO entre 1 e 5
  // segundos: numa mensagem 1s, na seguinte 4s, na outra 2s... como uma
  // pessoa digitando de verdade. Nunca responde na hora e nunca passa de 5s.
  const pausa = 1000 + Math.floor(Math.random() * 4000);
  setTimeout(() => {
    responderComIA(phone, jid, Number(registro.conversa_id)).catch((err) => {
      console.error(LOG_PREFIX, "Erro na IA de atendimento:", err.message);
    });
  }, pausa);
}

async function onMessagesUpsert(payload) {
  if (!payload || payload.type !== "notify") return;
  const messages = payload.messages || [];
  for (const msg of messages) {
    try {
      await handleIncomingMessage(msg);
    } catch (err) {
      console.error(LOG_PREFIX, "Erro ao processar mensagem:", err.message);
    }
  }
}

// ───────────────────── Pareamento por número (v6.10.0) ─────────────────────
// Caminho alternativo ao QR Code: o servidor pede ao WhatsApp um código de
// 8 dígitos para o número informado. No celular da empresa:
//   WhatsApp → Dispositivos conectados → Conectar dispositivo →
//   "Conectar com número de telefone" → digitar o código.
// Não depende de câmera nem do tempo de validade do QR.
const PARING_MAX_TENTATIVAS = 5;

function formatarCodigoPareamento(codigo) {
  const limpo = String(codigo || "")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase();
  if (limpo.length <= 4) return limpo;
  return limpo.slice(0, 4) + "-" + limpo.slice(4, 8);
}

// v6.11.0 — UM CÓDIGO POR TENTATIVA (ERA AQUI QUE O CÓDIGO MORRIA).
// Antes existia um laço de até 6 pedidos. Cada novo pedido ao WhatsApp CANCELA
// o código anterior; como o primeiro podia demorar, o laço pedia outro e o
// painel mostrava um código já inválido. Resultado no celular: "Não foi
// possível conectar o dispositivo".
const PAIRING_VALIDADE_MS = 120000;

async function gerarCodigoPareamento(sock, telefone) {
  const numero = normalizeNumber(telefone);
  if (!numero) {
    runtime.pairingErro = "Informe o número do WhatsApp com DDI (55) e DDD.";
    return;
  }
  // v6.17.0 — UM SOCKET, UM CÓDIGO (E UM SÓ!).
  // Cada novo pedido ao WhatsApp CANCELA o código anterior. Era isso que
  // deixava na tela um código já morto e fazia o celular responder
  // "Não foi possível conectar o dispositivo".
  if (runtime.pairing && runtime.pairingExpiraEm && runtime.pairingExpiraEm > Date.now()) return;
  if (runtime.pairingSocket === sock && runtime.pairingSolicitando) return;
  if (runtime.pairingSocket === sock && runtime.pairing) return;
  runtime.pairingSocket = sock;
  runtime.pairingSolicitando = true;
  runtime.pairingTentativas += 1;
  runtime.status = "pairing";
  runtime.pairing = null;
  runtime.pairingEm = null;
  runtime.pairingExpiraEm = null;
  runtime.pairingErro = null;
  runtime.qr = null;
  runtime.qrEm = null;

  try {
    if (sock.authState && sock.authState.creds && sock.authState.creds.registered) {
      runtime.pairingErro =
        'Este servidor já tem um número pareado. Use "Reconectar do zero" para trocar de número.';
      return;
    }
    // v6.14.0 — SEM ABORTAR EM 20 SEGUNDOS.
    // Antes o pedido era cortado em 20s e o socket era fechado. Em hospedagem
    // lenta (Render acordando) o WhatsApp devolvia o código em 25-30s — e ele
    // era jogado fora, então parecia que "nunca gerava". Agora esperamos o
    // WhatsApp responder de verdade; o painel acompanha pelo status e mostra
    // os 8 dígitos no instante em que eles chegam.
    const codigo = await sock.requestPairingCode(numero);
    if (runtime.sock !== sock) return;
    if (codigo) {
      runtime.pairing = formatarCodigoPareamento(codigo);
      runtime.pairingEm = Date.now();
      runtime.pairingExpiraEm = Date.now() + PAIRING_VALIDADE_MS;
      runtime.pairingPhone = numero;
      // O código chegou: qualquer aviso anterior deixa de valer.
      runtime.pairingErro = null;
      setError(null);
      log("Código de pareamento gerado para", formatPhoneBR(numero));
      return;
    }
    runtime.pairingErro =
      'O WhatsApp não devolveu o código. Toque em "Gerar código" para receber um novo.';
  } catch (err) {
    const motivo = String((err && err.message) || "");
    const expirou = /excedeu|timeout|timed out/i.test(motivo);
    const semConexao = /connection closed|connection failure|closed|not open|socket/i.test(
      motivo
    );
    const numeroPareamento = runtime.pairingPhone;
    runtime.pairingErro = expirou
      ? 'O WhatsApp não devolveu o código (conexão lenta). Toque em "Gerar código" novamente — o servidor refaz a sessão e pede outra vez.'
      : semConexao
      ? 'A conexão com o WhatsApp fechou antes de o código ser pedido. Toque em "Gerar código" de novo — o servidor refaz a conexão e pede outra vez.'
      : 'O WhatsApp recusou o pedido do código (' +
        (motivo || "sem detalhe") +
        '). Toque em "Gerar código" para tentar novamente em alguns segundos.';
    log("Falha ao gerar o código de pareamento:", motivo);
    // v6.15.0 — O FECHAMENTO AQUI É INTENCIONAL.
    // Antes, fechar o socket disparava o aviso de "conexão encerrada", que
    // sobrescrevia este motivo e o painel mostrava sempre a mesma frase
    // genérica. Agora o servidor sabe que o fechamento foi de propósito.
    runtime.pairingAbortando = true;
    try {
      if (runtime.sock === sock) sock.end(undefined);
    } catch (e) {
      /* ignora */
    }
    if (runtime.status === "pairing") runtime.status = "disconnected";
    // v6.14.0 — NOVA TENTATIVA AUTOMÁTICA, agora com o número guardado antes
    // do fechamento (o aviso de fechamento zera runtime.pairingPhone).
    if (semConexao && numeroPareamento && runtime.pairingTentativas <= 2) {
      setTimeout(() => {
        if (runtime.pairing) return;
        runtime.pairingErro = null;
        runtime.pairingSocket = null;
        runtime.pairingSolicitando = false;
        runtime.pairingPhone = numeroPareamento;
        log("Refazendo a sessão de pareamento automaticamente...");
        connect({ pairingPhone: numeroPareamento }).catch(() => {});
      }, 2000);
    }
  } finally {
    runtime.pairingSolicitando = false;
  }
}

// Prepara uma sessão nova e devolve o código de pareamento para o painel.
async function conectarPorNumero(telefone, opcoes) {
  const numero = normalizeNumber(telefone);
  const forcarNovo = !!(opcoes && opcoes.novo);
  if (!numero || numero.length < 12 || numero.length > 15) {
    return {
      ok: false,
      erro: "Informe o número completo com DDI (55) e DDD. Exemplo: 5511999998888.",
    };
  }
  // v6.17.0 — QUANDO REAPROVEITAR E QUANDO RECOMEÇAR.
  // Reaproveita SÓ se existe um código vivo na tela (para o celular que vai
  // digitar). Em qualquer outro caso a sessão é refeita do zero: pedir um
  // segundo código na mesma conexão CANCELA o primeiro, e o celular responde
  // "Não foi possível conectar o dispositivo".
  // Antes, o painel pedia o código de novo na mesma conexão e o código que
  // estava na tela morria justamente na hora em que o usuário digitava.
  const codigoVivo =
    !!(runtime.pairing && runtime.pairingExpiraEm && runtime.pairingExpiraEm > Date.now());
  const mesmaSessao =
    runtime.pairingPhone === numero &&
    !forcarNovo &&
    runtime.sock &&
    runtime.sock.ws !== undefined &&
    !isRegistered();
  if (mesmaSessao && codigoVivo) {
    log("Código ainda válido para", formatPhoneBR(numero), "— devolvendo o mesmo código.");
    return { ok: true, pedindo: true, codigo: runtime.pairing, numero: numero, status: runtime.status };
  }
  if (mesmaSessao && runtime.pairingSolicitando) {
    log("O código já está sendo pedido nesta conexão:", formatPhoneBR(numero));
    return { ok: true, pedindo: true, numero: numero, status: runtime.status };
  }
  if (forcarNovo) {
    log("Pedido de código NOVO — a sessão será refeita do zero para não cancelar o anterior.");
  }
  // Pareamento sempre começa do zero: a sessão antiga sai do caminho.
  runtime.manualStop = true;
  try {
    if (runtime.sock) {
      try {
        runtime.sock.end(undefined);
      } catch (e) {
        /* ignora */
      }
    }
  } catch (e) {
    /* ignora */
  }
  runtime.sock = null;
  runtime.starting = false;
  connectInicio = 0;
  await new Promise((r) => setTimeout(r, 600));
  clearAuthDir();
  // v6.14.0 — não espera o Backend para responder ao painel.
  callAgent({ acao: "sessao_apagar" }).catch(() => {});
  sessionBackupInfo = { existe: false, em: null, ultimoErro: null };
  // Não trazer sessão antiga do Backend no meio do pareamento.
  restaurarTentado = true;
  runtime.pairing = null;
  runtime.pairingEm = null;
  runtime.pairingExpiraEm = null;
  runtime.pairingErro = null;
  runtime.pairingTentativas = 0;
  runtime.pairingSocket = null;
  runtime.pairingSolicitando = false;
  runtime.pairingPhone = numero;
  runtime.qr = null;
  runtime.qrEm = null;
  runtime.attempts = 0;
  runtime.qrTentativas = 0;
  runtime.qrRenovacoes = 0;
  // v6.16.0 — pareamento novo: recomeça a negociação de versão (causa do 405).
  runtime.erros405 = 0;
  runtime.browserModo = 0;
  runtime.manualStop = false;

  // Um código válido já está na tela: devolve na hora, sem refazer a sessão
  // (refazer fecharia o socket e mataria o código que o celular vai digitar).
  if (runtime.pairing) {
    return {
      ok: true,
      pedindo: true,
      codigo: runtime.pairing,
      numero: numero,
      status: runtime.status,
    };
  }

  log("Pareamento por número solicitado:", formatPhoneBR(numero));
  // v6.14.0 — INICIAR E RESPONDER NA HORA.
  // A conexão e o pedido do código seguem em segundo plano. A rota responde
  // em menos de 1 segundo e o painel acompanha pelo /api/status — assim ele
  // nunca mais fica “carregando”, mesmo quando a hospedagem está acordando.
  connect({ pairingPhone: numero }).catch((err) => {
    runtime.pairingErro = "Falha ao iniciar a sessão de pareamento: " + err.message;
  });
  return { ok: true, pedindo: true, numero: numero, status: runtime.status };
}

async function connect(opcoes) {
  if (runtime.starting) {
    // v6.9.1 — ANTES: respondia "já em andamento" e a conexão travada ficava
    // travada para sempre (status "connecting", sem QR, sem erro). Era isso
    // que deixava o painel preso em "O QR Code expirou".
    // AGORA: se passou de 45s, a tentativa anterior é considerada morta e o
    // socket é refeito na hora.
    if (connectInicio && Date.now() - connectInicio < CONNECT_TIMEOUT_MS) {
      log("Conexão já em andamento, ignorando chamada duplicada.");
      return;
    }
    log("Conexão anterior travada há mais de 45s. Reiniciando o socket do zero.");
    try {
      if (runtime.sock) runtime.sock.end(undefined);
    } catch (e) {
      /* ignora */
    }
    runtime.sock = null;
    runtime.starting = false;
  }
  runtime.starting = true;
  connectInicio = Date.now();
  runtime.manualStop = false;
  // v6.15.0 — cada subida começa com o aviso de fechamento "limpo".
  runtime.pairingAbortando = false;
  // v6.10.0 — quando vem um número, esta subida é de PAREAMENTO por código.
  const numeroPareamento =
    opcoes && opcoes.pairingPhone ? normalizeNumber(opcoes.pairingPhone) : runtime.pairingPhone;
  if (numeroPareamento) runtime.pairingPhone = numeroPareamento;
  // v6.16.0 — numa nova tentativa de pareamento o aviso anterior não vale
  // mais. Sem esta limpeza, um aviso velho travava o pedido do código na
  // conexão nova (a vigia parava por causa dele e nada era pedido).
  if (numeroPareamento) runtime.pairingErro = null;
  setError(null);
  runtime.status = "connecting";

  try {
    if (runtime.sock) {
      try {
        runtime.sock.end(undefined);
      } catch (e) {
        /* ignora */
      }
      runtime.sock = null;
    }

    const lib = await carregarBaileys();
    if (!lib.makeWASocket || !lib.useMultiFileAuthState) {
      throw new Error(
        "Motor do WhatsApp não carregou. Instale as dependências de novo no servidor (npm install) para pegar a versão 7."
      );
    }
    // v6.8.0 — se a hospedagem não tem disco persistente, a sessão vem do
    // Backend. Sem isso, cada reinício apagava o vínculo do número.
    if (!credsExist() && !restaurarTentado) {
      // v6.9.0 — uma única tentativa por subida (não a cada renovação).
      restaurarTentado = true;
      await restaurarSessaoDoBackend();
    }
    const authState = await lib.useMultiFileAuthState(AUTH_DIR);
    // v6.9.1 — TEMPO LIMITE NO DOWNLOAD DA VERSÃO DO WHATSAPP WEB.
    // Sem isso, quando essa consulta demorava (ou travava), o servidor ficava
    // em "connecting" sem criar socket e sem emitir QR — o painel girava para
    // sempre. Agora, se não responder em 6 segundos, seguimos sem ela.
    // v6.16.0 — A VERSÃO DO WHATSAPP WEB É A CAUSA DO CÓDIGO 405.
    // Antes: uma única consulta de 15s; se ela falhasse, o servidor seguia com
    // a versão antiga interna e o WhatsApp fechava a conexão com 405.
    // Agora: 3 caminhos, 2 tentativas e 12s de prazo em cada um.
    const version = await resolverVersaoWhatsapp(lib);
    runtime.webVersion = Array.isArray(version) ? version.join(".") : null;
    log(
      "Versão do WhatsApp Web em uso:",
      runtime.webVersion || "interna da biblioteca",
      "(" + String(runtime.webVersionOrigem || "origem desconhecida") + ")"
    );

    const sock = lib.makeWASocket({
      version: version,
      auth: {
        creds: authState.state.creds,
        keys: lib.makeCacheableSignalKeyStore(authState.state.keys, logger),
      },
      logger: logger,
      // v6.1.0 — assinatura de navegador explícita. Quando ela ia como
      // undefined o WhatsApp às vezes recusava a sessão antes de emitir o
      // QR Code, e o painel ficava preso em "Gerando QR...".
      // v6.10.0 — no pareamento por NÚMERO usamos a assinatura de desktop,
      // que é a que o WhatsApp aceita para devolver o código de 8 dígitos.
      // v6.16.0 — assinatura escolhida por função, para poder alternar sozinha
      // quando o WhatsApp responde 405 (antes era fixa e o erro se repetia).
      browser: assinaturaNavegador(lib, !!runtime.pairingPhone, runtime.browserModo),
      syncFullHistory: false,
      markOnlineOnConnect: false,
      generateHighQualityLinkPreview: false,
      msgRetryCounterCache: createTinyCache(),
      // Devolve a mensagem ORIGINAL quando o cliente pede reenvio.
      // Nunca devolver vazio: é exatamente isso que deixa o cliente
      // preso no balão "Aguardando mensagem".
      getMessage: async (key) => {
        const original = getSentMessage(key && key.id);
        return original || undefined;
      },
    });

    runtime.sock = sock;
    // v6.8.0 — salva no disco E agenda o backup no Backend.
    sock.ev.on("creds.update", () => {
      Promise.resolve(authState.saveCreds())
        .then(() => {
          // v6.11.0 — só guarda no Backend a sessão de um número REALMENTE
          // conectado. Antes, um pareamento interrompido gravava credenciais
          // "meio registradas" que voltavam em cada subida e impediam o
          // celular de confirmar o código novo.
          if (runtime.status === "connected") agendarBackupSessao();
        })
        .catch((e) => console.error(LOG_PREFIX, "Erro ao salvar credenciais:", e && e.message));
    });
    sock.ev.on("connection.update", (update) => {
      onConnectionUpdate(update, sock).catch((err) => {
        console.error(LOG_PREFIX, "Erro em connection.update:", err.message);
      });
    });
    sock.ev.on("messages.upsert", (payload) => {
      onMessagesUpsert(payload).catch((err) => {
        console.error(LOG_PREFIX, "Erro em messages.upsert:", err.message);
      });
    });

    // v6.18.0 — AQUI NÃO SE PEDE MAIS O CÓDIGO.
    // Pedir logo depois do socket (como fazia a v6.17.0) é justamente o que o
    // WhatsApp recusa: sem o sinal de QR a conexão ainda não terminou a
    // apresentação e o pedido volta como falha (428/408), deixando o código
    // sem validade no celular. O pedido correto acontece em onConnectionUpdate,
    // no primeiro aviso de QR. Este bloco é só rede de segurança.
    if (runtime.pairingPhone && !isRegistered()) {
      const numeroPedido = runtime.pairingPhone;
      // v6.18.0 — REDE DE SEGURANÇA, E SÓ ISSO.
      // O pedido principal acontece no primeiro aviso de QR (onConnectionUpdate).
      // Aqui só cobrimos o caso raro de a conexão abrir sem o aviso de QR: passados
      // 20 segundos, pedimos UMA vez. Nada de pedir cedo nem de pedir duas vezes —
      // cada novo pedido no mesmo socket cancela o código que já está na tela.
      setTimeout(() => {
        if (runtime.sock !== sock) return;
        if (isRegistered()) return;
        if (runtime.pairing || runtime.pairingSolicitando) return;
        log("Sem aviso de QR em 20s. Pedindo o código de 8 dígitos uma única vez...");
        gerarCodigoPareamento(sock, numeroPedido).catch(() => {});
      }, 20000);
      // Rede de segurança: se em 45s nada chegou e também não houve erro,
      // registra o motivo real em vez de deixar a tela girando sem explicação.
      setTimeout(() => {
        if (runtime.sock !== sock) return;
        if (runtime.pairing || runtime.pairingErro || runtime.pairingSolicitando) return;
        runtime.pairingErro =
          'O WhatsApp não devolveu o código desta vez. Toque em "Gerar código" para receber um novo — o servidor refaz a conexão e pede outro código limpo.';
      }, 45000);
    }

    log("Socket iniciado. Sessão salva:", credsExist() ? "sim" : "não");

    // v6.19.0 — O EMPURRÃO AUTOMÁTICO DE QR FOI REMOVIDO.
    // Ele recriava o socket quando nenhum QR aparecia e, com o pareamento por
    // código, isso matava o socket que estava pedindo o código. Hoje existe
    // apenas a rede de segurança do pedido do código (20s e 45s), logo abaixo.
  } catch (err) {
    runtime.status = "disconnected";
    setError("Falha ao iniciar a conexão: " + err.message);
    console.error(LOG_PREFIX, "Erro ao iniciar conexão:", err.message);
  } finally {
    runtime.starting = false;
    connectInicio = 0;
  }
}

async function disconnect() {
  runtime.manualStop = true;
  runtime.attempts = 0;
  // v6.10.0 — sai do modo pareamento por número.
  runtime.pairingPhone = null;
  runtime.pairing = null;
  runtime.pairingEm = null;
  runtime.pairingExpiraEm = null;
  runtime.pairingErro = null;
  runtime.pairingTentativas = 0;
  runtime.pairingSocket = null;
  runtime.pairingSolicitando = false;
  try {
    if (runtime.sock) runtime.sock.end(undefined);
  } catch (e) {
    /* ignora */
  }
  runtime.sock = null;
  runtime.status = "disconnected";
  runtime.qr = null;
  runtime.me = null;
  log("Desconectado manualmente");
}

// Remove o vínculo no celular e apaga a sessão salva (conectar do zero).
async function resetSession() {
  runtime.manualStop = true;
  try {
    if (runtime.sock) {
      try {
        await withTimeout(runtime.sock.logout(), 10000, "Logout");
      } catch (e) {
        /* segue limpando */
      }
      try {
        runtime.sock.end(undefined);
      } catch (e) {
        /* ignora */
      }
    }
  } catch (e) {
    /* ignora */
  }
  runtime.sock = null;
  clearAuthDir();
  runtime.status = "disconnected";
  runtime.qr = null;
  // v6.10.0 — reconectar do zero também limpa o estado de pareamento.
  runtime.pairing = null;
  runtime.pairingEm = null;
  runtime.pairingErro = null;
  runtime.pairingPhone = null;
  runtime.pairingTentativas = 0;
  runtime.me = null;
  runtime.attempts = 0;
  runtime.starting = false;
  // v6.19.0 — reconectar do zero NÃO abre conexão nenhuma.
  // Sem QR Code, o próximo passo é o painel pedir um código de pareamento —
  // abrir um socket aqui só criaria uma sessão concorrente.
  runtime.manualStop = true;
  setError(null);
}

// ───────────────────────────── Cobrança / confirmações ─────────────────────────────
function buildMessageTemplate(daysDiff, nome, valor, link) {
  const v = formatCurrency(valor);
  const app = link || "https://kairostempodedeus.com/cliente";
  if (daysDiff < 0) {
    const d = Math.abs(daysDiff);
    return (
      "⚠️ Olá, " + nome + "! Tudo bem? 😊\n\n" +
      "Percebemos que sua parcela de " + v + " venceu há " + d + (d === 1 ? " dia" : " dias") + " 📅.\n\n" +
      "Para regularizar sua situação e manter sua linha de crédito ativa 💙, realize o pagamento o quanto antes.\n\n" +
      "📱 Aplicativo: 🔗 " + app + "\n\n💙 Loja Kairós"
    );
  }
  if (daysDiff === 0) {
    return (
      "📢 Olá, " + nome + "! Tudo bem? 😊\n\n" +
      "Sua parcela de " + v + " vence hoje 📝💳✨. Pague hoje para evitar juros e manter seu bom histórico.\n\n" +
      "🔗 " + app + "\n\nKairós Crédito 💙🚀"
    );
  }
  if (daysDiff === 1) {
    return (
      "🌟 Olá, " + nome + "! Sua parcela de " + v + " vence amanhã 📅. Mensagem automática para ajudar na sua organização.\n\n" +
      "🔗 " + app + "\n\n💙 Loja Kairós"
    );
  }
  return (
    "🌟 Olá, " + nome + "! Sua parcela de " + v + " vence em " + daysDiff + " dias 📅. Mensagem automática para ajudar na sua organização.\n\n" +
    "🔗 " + app + "\n\n💙 Loja Kairós"
  );
}

function buildMessage(nome, valor, vencimento, link) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const venc = new Date(String(vencimento || "").slice(0, 10) + "T00:00:00");
  const diff = isNaN(venc.getTime()) ? 0 : Math.round((venc - hoje) / 86400000);
  return buildMessageTemplate(diff, nome, valor, link);
}

async function saveMessageRecord(rec) {
  try {
    const res = await callAgent({
      acao: "salvar_mensagem",
      registro: {
        client_id: rec.client_id || null,
        parcela_id: rec.parcela_id || null,
        cliente_nome: rec.cliente_nome,
        whatsapp: rec.whatsapp,
        mensagem: rec.mensagem,
        status: rec.status,
        erro: rec.erro || null,
        tipo: rec.tipo || "manual",
      },
    });
    if (!res || res.ok !== true) {
      console.error(LOG_PREFIX, "Não foi possível salvar o histórico de mensagem.");
    }
  } catch (e) {
    console.error(LOG_PREFIX, "Erro ao salvar histórico de mensagem:", e.message);
  }
}

const DEFAULT_CONFIRMACAO =
  "✅ Olá, {nome}! Pagamento confirmado com sucesso! 💙\n\n" +
  "📄 Parcela: {parcela} de {produto}\n" +
  "💰 Valor: {valor}\n" +
  "📅 Data do pagamento: {data}\n\n" +
  "Agradecemos pela sua confiança! Continuamos à disposição. 🙌\n\n" +
  "💙 {empresa}";

function fillTokens(template, map) {
  let out = String(template || "");
  Object.keys(map).forEach((key) => {
    out = out.split("{" + key + "}").join(String(map[key] == null ? "" : map[key]));
  });
  return out;
}

// ── Versículo do dia (v6.2.0) ──────────────────────────────────────
// Depois da confirmação de pagamento o cliente recebe uma SEGUNDA
// mensagem com um versículo sorteado. A lista e o liga/desliga ficam no
// painel; este é o texto usado quando nada foi configurado ainda.
const DEFAULT_VERSICULOS = [
  "Salmos 23:1 — O Senhor é o meu pastor; nada me faltará.",
  "Filipenses 4:19 — O meu Deus, segundo as suas riquezas, suprirá todas as vossas necessidades em glória, por Cristo Jesus.",
  "Provérbios 3:5 — Confia no Senhor de todo o teu coração e não te estribes no teu próprio entendimento.",
  "Jeremias 29:11 — Eu bem sei os pensamentos que tenho a vosso respeito, diz o Senhor: pensamentos de paz e não de mal, para vos dar o fim que esperais.",
  "Isaías 41:10 — Não temas, porque eu sou contigo; não te assombres, porque eu sou teu Deus. Eu te fortaleço, e te ajudo, e te sustento com a destra da minha justiça.",
  "Salmos 37:5 — Entrega o teu caminho ao Senhor; confia nele, e ele o fará.",
  "Mateus 6:33 — Buscai primeiro o reino de Deus e a sua justiça, e todas estas coisas vos serão acrescentadas.",
  "Josué 1:9 — Esforça-te e tem bom ânimo; não pasmes, nem te espantes, porque o Senhor teu Deus é contigo por onde quer que andares.",
  "Salmos 121:1-2 — Elevo os meus olhos para os montes: de onde me vem o socorro? O meu socorro vem do Senhor, que fez o céu e a terra.",
  "Provérbios 16:3 — Entrega ao Senhor as tuas obras, e os teus pensamentos serão estabelecidos.",
  "2 Coríntios 9:8 — Deus é poderoso para fazer abundar em vós toda a graça, para que, tendo sempre o suficiente, abundeis em toda boa obra.",
  "Salmos 34:10 — Os leõezinhos sofrem fome, mas aos que buscam ao Senhor bem nenhum faltará.",
  "Romanos 8:28 — Sabemos que todas as coisas contribuem juntamente para o bem daqueles que amam a Deus.",
  "Deuteronômio 28:12 — O Senhor te abrirá o seu bom tesouro, o céu, para abençoar toda a obra das tuas mãos.",
  "Salmos 118:24 — Este é o dia que fez o Senhor; regozijemo-nos e alegremo-nos nele.",
];

function listaDeVersiculos(cfg) {
  const bruto = cfg && cfg.versiculos ? String(cfg.versiculos) : "";
  const linhas = bruto
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  return linhas.length > 0 ? linhas : DEFAULT_VERSICULOS;
}

// Sorteia um versículo da lista. Pode repetir entre clientes diferentes —
// é proposital: o importante é não ser sempre o mesmo texto.
function sortearVersiculo(cfg, nome) {
  const lista = listaDeVersiculos(cfg);
  const escolhido = lista[Math.floor(Math.random() * lista.length)] || "";
  const texto = fillTokens(escolhido, {
    nome: nome || "Cliente",
    empresa: "Kairós",
  });
  return texto ? "📖 Palavra para o seu dia:\n\n" + texto + "\n\n💙 Kairós" : "";
}

// ── Aviso para o administrador (v5.7.0) ─────────────────────────────
// Toda vez que uma parcela é confirmada, o DONO do sistema recebe no
// WhatsApp quem pagou, qual parcela e qual valor. O número vem do painel,
// com este padrão caso nada esteja configurado.
const ADMIN_ALERT_PHONE_FALLBACK = "5511917892165";

const DEFAULT_ADMIN_ALERT =
  "💰 Pagamento recebido!\n\n" +
  "👤 Cliente: {nome}\n" +
  "📄 Parcela: {parcela} de {produto}\n" +
  "💵 Valor: {valor}\n" +
  "📅 Data do pagamento: {data}\n" +
  "📱 WhatsApp do cliente: {whatsapp}";

function buildAdminAlert(cfg, p, client) {
  const carne = p.carne || null;
  const dataPago = p.data_pagamento || (p.pago_em ? String(p.pago_em).slice(0, 10) : "");
  const template = (cfg && cfg.admin_mensagem) || DEFAULT_ADMIN_ALERT;
  return fillTokens(template, {
    nome: (client && client.full_name) || "Cliente",
    parcela: p.numero,
    produto: (carne && carne.product_name) || "Carnê",
    valor: formatCurrency(p.valor),
    data: dataPago ? formatDateBR(dataPago) : "",
    vencimento: p.vencimento ? formatDateBR(p.vencimento) : "",
    whatsapp: formatPhoneBR(client && client.whatsapp),
    empresa: "Kairós",
  });
}

async function sendAdminAlerta(cfg, p, client) {
  try {
    if (cfg && cfg.admin_alerta_ativo === false) return { ok: false, error: "Aviso desativado" };
    const numero = normalizeNumber((cfg && cfg.admin_whatsapp) || ADMIN_ALERT_PHONE_FALLBACK);
    if (!numero) return { ok: false, error: "Número do administrador não configurado" };
    const texto = buildAdminAlert(cfg, p, client);
    const resultado = await sendToPhone(numero, texto);
    if (!resultado.ok) {
      console.error(LOG_PREFIX, "Aviso ao administrador falhou:", resultado.error);
    } else {
      log("Aviso de pagamento enviado ao administrador:", clienteNomeSeguro(client));
    }
    return resultado;
  } catch (err) {
    console.error(LOG_PREFIX, "Erro ao avisar o administrador:", err.message);
    return { ok: false, error: err.message };
  }
}

function clienteNomeSeguro(client) {
  return (client && client.full_name) || "Cliente";
}

// Envia o versículo do dia para o cliente depois da confirmação.
async function sendVersiculoPagamento(cfg, jid, client, p, phone) {
  const nome = (client && client.full_name) || "Cliente";
  try {
    if (cfg && cfg.versiculo_ativo === false) return { ok: false, motivo: "desativado" };
    if (!runtime.sock || runtime.status !== "connected") return { ok: false, motivo: "desconectado" };

    const texto = sortearVersiculo(cfg, nome);
    if (!texto) return { ok: false, motivo: "sem versiculo" };

    const enviada = await withTimeout(
      runtime.sock.sendMessage(jid, { text: texto }),
      30000,
      "Envio do versículo"
    );
    if (enviada && enviada.key && enviada.key.id) rememberSent(enviada.key.id, enviada.message);
    runtime.messagesSent += 1;

    await saveMessageRecord({
      client_id: client && client.id,
      parcela_id: p && p.id,
      cliente_nome: nome,
      whatsapp: phone,
      mensagem: texto,
      status: "enviado",
      tipo: "versiculo",
    });
    log("Versículo enviado para", nome);
    return { ok: true };
  } catch (err) {
    console.error(LOG_PREFIX, "Falha ao enviar o versículo:", err.message);
    try {
      await saveMessageRecord({
        client_id: client && client.id,
        parcela_id: p && p.id,
        cliente_nome: nome,
        whatsapp: phone,
        mensagem: sortearVersiculo(cfg, nome) || "(versículo)",
        status: "falhou",
        erro: err.message,
        tipo: "versiculo",
      });
    } catch (e) {
      /* histórico é opcional */
    }
    return { ok: false, error: err.message };
  }
}

let confirmRunning = false;
let confirmStartedAt = 0;
const confirmFailCount = {};

async function sendPaymentConfirmations() {
  if (runtime.status !== "connected" || !runtime.sock) return;
  if (confirmRunning) {
    if (confirmStartedAt && Date.now() - confirmStartedAt > 120000) {
      confirmRunning = false;
    } else {
      return;
    }
  }
  confirmRunning = true;
  confirmStartedAt = Date.now();

  try {
    // MARCO DE INÍCIO: a função wpp-agente aplica o campo iniciar_em da
    // configuração. Nada é enviado para pagamentos ANTERIORES ao momento em
    // que a confirmação foi ativada — só o que o cliente pagar daqui pra frente.
    const desde = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const lote = await callAgent({ acao: "confirmacao_lote", desde });
    if (!lote || lote.ok !== true) {
      if (lote && lote.erro) console.error(LOG_PREFIX, "Confirmações:", lote.erro);
      return;
    }

    const cfg = lote.config;
    if (cfg && cfg.ativo === false) return;
    const template = (cfg && cfg.mensagem) || DEFAULT_CONFIRMACAO;

    const parcelas = Array.isArray(lote.parcelas) ? lote.parcelas : [];
    if (parcelas.length === 0) return;

    for (const p of parcelas) {
      const client = p.cliente || null;
      if (!client || !client.whatsapp) continue;

      // Reserva atômica: a mesma parcela nunca é avisada duas vezes.
      const claim = await callAgent({ acao: "confirmacao_marcar", parcela_id: p.id });
      if (!claim || claim.ok !== true) continue;

      // v5.7.0 — aviso para o administrador. Sai independente de o cliente
      // ter recebido (número sem WhatsApp, por exemplo): o dinheiro entrou e
      // você precisa saber. Como a parcela acabou de ser reservada, o aviso
      // também não se repete.
      await sendAdminAlerta(cfg, p, client);

      const phone = normalizeNumber(client.whatsapp);
      const nome = client.full_name || "Cliente";
      const dataPago = p.data_pagamento || (p.pago_em ? String(p.pago_em).slice(0, 10) : "");
      const carne = p.carne || null;
      const mensagem = fillTokens(template, {
        nome: nome,
        valor: formatCurrency(p.valor),
        parcela: p.numero,
        produto: (carne && carne.product_name) || "Carnê",
        data: dataPago ? formatDateBR(dataPago) : "",
        link: (carne && carne.link) || "",
        empresa: "Kairós",
      });

      try {
        const destino = await resolveJid(phone);
        if (destino.existe === false) {
          await saveMessageRecord({
            client_id: client.id,
            parcela_id: p.id,
            cliente_nome: nome,
            whatsapp: phone,
            mensagem: mensagem,
            status: "falhou",
            erro: "Número não possui WhatsApp",
            tipo: "confirmacao",
          });
          continue;
        }
        const conf = await withTimeout(
          runtime.sock.sendMessage(destino.jid, { text: mensagem }),
          30000,
          "Envio"
        );
        if (conf && conf.key && conf.key.id) rememberSent(conf.key.id, conf.message);
        delete confirmFailCount[p.id];
        await saveMessageRecord({
          client_id: client.id,
          parcela_id: p.id,
          cliente_nome: nome,
          whatsapp: phone,
          mensagem: mensagem,
          status: "enviado",
          tipo: "confirmacao",
        });
        log("Confirmação enviada para", nome);

        // v6.2.0 — SEGUNDA MENSAGEM: um versículo sorteado, logo em seguida.
        // Fica num try/catch próprio: se o versículo falhar, a confirmação
        // que já saiu continua valendo e a parcela não volta para a fila.
        await sendVersiculoPagamento(cfg, destino.jid, client, p, phone);

        await new Promise((r) => setTimeout(r, 2000));
      } catch (err) {
        confirmFailCount[p.id] = (confirmFailCount[p.id] || 0) + 1;
        const tentativas = confirmFailCount[p.id];
        if (tentativas < 5) {
          await callAgent({ acao: "confirmacao_desmarcar", parcela_id: p.id });
        }
        if (tentativas === 1 || tentativas >= 5) {
          await saveMessageRecord({
            client_id: client.id,
            parcela_id: p.id,
            cliente_nome: nome,
            whatsapp: phone,
            mensagem: mensagem,
            status: "falhou",
            erro: tentativas >= 5 ? "Falha repetida: " + err.message : err.message,
            tipo: "confirmacao",
          });
        }
      }
    }
  } catch (err) {
    console.error(LOG_PREFIX, "Erro na varredura de confirmações:", err.message);
  } finally {
    confirmRunning = false;
    confirmStartedAt = 0;
  }
}

// ───────────────────────── Pré-cobrança (v5.8.0) ─────────────────────────
// Avisos automáticos ANTES do vencimento e no dia, SÓ para parcelas em aberto.
// 07:00 → 5 dias antes, 2 dias antes e no dia do vencimento.
// 16:00 → segundo aviso do dia do vencimento.
// Cada etapa é reservada no banco antes do envio, então a mesma parcela nunca
// recebe a mesma etapa duas vezes — nem se o serviço reiniciar no meio.
// v5.9.0 — Intervalo entre um cliente e outro na pré-cobrança.
// Nada de disparo em massa: espera um tempo aleatório entre 5 e 20 segundos
// antes de mandar a próxima mensagem. O "aleatório" é importante — mandar
// sempre no mesmo ritmo é justamente o padrão que o WhatsApp identifica como
// robô. Pode ser ajustado pelas variáveis abaixo, se algum dia precisar.
const PRECOBRANCA_ESPERA_MIN_MS = 5 * 1000; // 5 segundos
const PRECOBRANCA_ESPERA_MAX_MS = 20 * 1000; // 20 segundos

function esperaEntreClientes() {
  const min = Math.max(0, Number(process.env.WPP_PRECOBRANCA_ESPERA_MIN || 0) * 1000 || PRECOBRANCA_ESPERA_MIN_MS);
  const max = Math.max(
    min,
    Number(process.env.WPP_PRECOBRANCA_ESPERA_MAX || 0) * 1000 || PRECOBRANCA_ESPERA_MAX_MS
  );
  return min + Math.floor(Math.random() * (max - min + 1));
}

const ETAPAS_PRECOBRANCA = {
  d5: { dias: 5, campoMensagem: "mensagem_d5", campoAtiva: "etapa_d5_ativa", titulo: "5 dias antes" },
  d2: { dias: 2, campoMensagem: "mensagem_d2", campoAtiva: "etapa_d2_ativa", titulo: "2 dias antes" },
  d0: { dias: 0, campoMensagem: "mensagem_d0", campoAtiva: "etapa_d0_ativa", titulo: "No dia (07:00)" },
  d0_tarde: { dias: 0, campoMensagem: "mensagem_d0_tarde", campoAtiva: "etapa_d0_tarde_ativa", titulo: "No dia (16:00)" },
};

const DEFAULT_PRECOBRANCA = {
  mensagem_d5:
    "🌟 Olá, {nome}! Tudo bem? 😊\n\n" +
    "Sua parcela de {valor} vence em 5 dias, no dia {vencimento} 📅.\n\n" +
    "Mensagem automática para ajudar na sua organização.\n\n🔗 {link}\n\n💙 {empresa}",
  mensagem_d2:
    "📅 Olá, {nome}! Faltam 2 dias para o vencimento da sua parcela de {valor} ({vencimento}).\n\n" +
    "Se já pagou, desconsidere esta mensagem. 😊\n\n🔗 {link}\n\n💙 {empresa}",
  mensagem_d0:
    "📢 Olá, {nome}! Sua parcela de {valor} vence hoje ({vencimento}) 📝💳\n\n" +
    "Pague hoje para evitar juros e manter seu bom histórico.\n\n🔗 {link}\n\n💙 {empresa}",
  mensagem_d0_tarde:
    "⏰ Olá, {nome}! Lembrete do fim do dia: sua parcela de {valor} vence hoje ({vencimento}).\n\n" +
    "Se já pagou, desconsidere esta mensagem. 😊\n\n🔗 {link}\n\n💙 {empresa}",
};

// Soma (ou subtrai) dias em uma data YYYY-MM-DD sem cair em fuso horário.
function shiftDateBRT(baseISO, dias) {
  try {
    const d = new Date(String(baseISO).slice(0, 10) + "T12:00:00");
    d.setDate(d.getDate() + Number(dias || 0));
    return d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  } catch (e) {
    return String(baseISO).slice(0, 10);
  }
}

function buildPrecobrancaMensagem(cfg, etapa, p, client) {
  const meta = ETAPAS_PRECOBRANCA[etapa] || ETAPAS_PRECOBRANCA.d0;
  const template =
    (cfg && cfg[meta.campoMensagem]) || DEFAULT_PRECOBRANCA[meta.campoMensagem] || "";
  const carne = p.carne || null;
  return fillTokens(template, {
    nome: (client && client.full_name) || "Cliente",
    valor: formatCurrency(p.valor),
    parcela: p.numero,
    produto: (carne && carne.productName) || (carne && carne.product_name) || "Carnê",
    vencimento: p.vencimento ? formatDateBR(p.vencimento) : "",
    dias: Number(meta.dias || 0),
    link: (carne && carne.link) || "https://kairostempodedeus.com/cliente",
    empresa: "Kairós",
  });
}

let precobrancaRunning = false;

// turno: "manha" (07:00) ou "tarde" (16:00).
// opcoes.forcar = true ignora o controle de "já rodou hoje" (botão do painel).
async function runPrecobranca(turno, opcoes) {
  const opts = opcoes || {};
  const hoje = todayBRT();
  const tarde = turno === "tarde";
  const chave = tarde ? "lastPrecobrancaTarde" : "lastPrecobrancaManha";

  if (precobrancaRunning) return { ok: false, erro: "Pré-cobrança já em execução" };
  if (runtime.status !== "connected" || !runtime.sock) {
    return { ok: false, erro: "WhatsApp não conectado" };
  }

  const estadoAtual = readState();
  if (!opts.forcar && estadoAtual[chave] === hoje) {
    return { ok: true, jaExecutada: true, enviados: 0, total: 0 };
  }

  precobrancaRunning = true;
  // v6.0.0 — a marca de "já rodou hoje" NÃO é mais gravada aqui.
  // Era exatamente isso que perdia o dia inteiro: se o WhatsApp estivesse
  // reconectando às 07:00, a rotina saía, mas a marca ficava registrada e
  // ninguém mais tentava. Agora a marca só é gravada no finally, quando a
  // varredura realmente terminou ("concluido").
  let concluido = false;
  writeState({ lastPrecobrancaAt: new Date().toISOString(), lastPrecobrancaTurno: turno });

  try {
    const cfgResp = await callAgent({ acao: "precobranca_config_get" });
    const cfg = (cfgResp && cfgResp.config) || null;
    if (!cfg) {
      concluido = true;
      return { ok: true, enviados: 0, total: 0, motivo: "Configuração não encontrada" };
    }
    if (cfg.ativo === false) {
      concluido = true;
      return { ok: true, enviados: 0, total: 0, motivo: "Pré-cobrança desativada" };
    }

    const nomes = tarde ? ["d0_tarde"] : ["d5", "d2", "d0"];
    const etapas = nomes
      .filter((n) => cfg[ETAPAS_PRECOBRANCA[n].campoAtiva] !== false)
      .map((n) => ({ etapa: n, data: shiftDateBRT(hoje, ETAPAS_PRECOBRANCA[n].dias) }));
    if (etapas.length === 0) {
      concluido = true;
      return { ok: true, enviados: 0, total: 0, motivo: "Todas as etapas estão desligadas" };
    }

    const lote = await callAgent({ acao: "precobranca_lote", etapas: etapas });
    if (!lote || lote.ok !== true) {
      // Sem "concluido": a checagem de 10 minutos vai tentar de novo.
      return { ok: false, erro: (lote && lote.erro) || "Falha ao consultar as parcelas" };
    }

    const semContato = Array.isArray(lote.sem_contato) ? lote.sem_contato : [];
    if (semContato.length > 0) {
      const nomes = semContato
        .slice(0, 8)
        .map((s) => (s && s.produto ? s.produto : "carnê") + " (" + (s && s.vencimento ? s.vencimento : "") + ")")
        .join(", ");
      log(
        "[PRECOBRANCA] " +
          semContato.length +
          " parcela(s) sem aviso por não ter cliente/WhatsApp cadastrado: " +
          nomes
      );
    }

    const parcelas = Array.isArray(lote.parcelas) ? lote.parcelas : [];
    if (parcelas.length === 0) {
      concluido = true;
      return { ok: true, enviados: 0, total: 0, semContato: semContato.length };
    }

    let enviados = 0;
    let falhas = 0;

    for (let indice = 0; indice < parcelas.length; indice += 1) {
      const p = parcelas[indice];
      const client = p.cliente || null;
      if (!client || !client.whatsapp) continue;

      // Reserva atômica da etapa: se já foi enviada, nem tenta de novo.
      const claim = await callAgent({
        acao: "precobranca_marcar",
        parcela_id: p.id,
        etapa: p.etapa,
      });
      if (!claim || claim.ok !== true) continue;

      const mensagem = buildPrecobrancaMensagem(cfg, p.etapa, p, client);
      const phone = normalizeNumber(client.whatsapp);
      const resultado = await sendToPhone(phone, mensagem);

      if (resultado.ok) {
        enviados += 1;
        await callAgent({
          acao: "precobranca_confirmar",
          parcela_id: p.id,
          etapa: p.etapa,
          status: "enviado",
        });
      } else {
        falhas += 1;
        // Libera a etapa para tentar de novo mais tarde no mesmo dia.
        await callAgent({ acao: "precobranca_desmarcar", parcela_id: p.id, etapa: p.etapa });
      }

      await saveMessageRecord({
        client_id: client.id,
        parcela_id: p.id,
        cliente_nome: client.full_name,
        whatsapp: phone,
        mensagem: mensagem,
        status: resultado.ok ? "enviado" : "falhou",
        erro: resultado.error,
        tipo: "precobranca",
      });

      // v5.9.0 — Um cliente por vez. Antes de mandar para o próximo, espera
      // um tempo aleatório entre 5 e 20 segundos. Não espera depois do
      // último, porque aí não existe próximo para proteger.
      if (indice < parcelas.length - 1) {
        const espera = esperaEntreClientes();
        log(
          "[PRECOBRANCA] Aguardando " + Math.round(espera / 1000) + "s antes do próximo cliente..."
        );
        await new Promise((r) => setTimeout(r, espera));
      }
    }

    concluido = true;
    writeState({ lastPrecobrancaEnviados: enviados });
    log(
      "[PRECOBRANCA] Turno " + turno + " finalizado. Enviadas: " + enviados +
        " | Falhas: " + falhas + " | Sem contato: " + semContato.length +
        " | Total: " + parcelas.length
    );
    return {
      ok: true,
      enviados: enviados,
      falhas: falhas,
      total: parcelas.length,
      semContato: semContato.length,
    };
  } catch (err) {
    console.error(LOG_PREFIX, "[PRECOBRANCA] Erro:", err.message);
    return { ok: false, erro: err.message };
  } finally {
    precobrancaRunning = false;
    // Marca o dia como cumprido só quando a varredura realmente terminou.
    if (concluido) writeState({ [chave]: hoje });
  }
}

// Chama a pré-cobrança do período que já passou do horário e ainda não rodou.
function checarPrecobrancasPendentes(origem) {
  const agora = minutesNowBRT();
  const hoje = todayBRT();
  const estado = readState();
  if (agora >= HORA_PRECOBRANCA_MANHA * 60 && estado.lastPrecobrancaManha !== hoje) {
    log("[PRECOBRANCA] Disparando turno da manhã (" + origem + ")");
    runPrecobranca("manha").catch(() => {});
  }
  if (agora >= HORA_PRECOBRANCA_TARDE * 60 && estado.lastPrecobrancaTarde !== hoje) {
    log("[PRECOBRANCA] Disparando turno da tarde (" + origem + ")");
    runPrecobranca("tarde").catch(() => {});
  }
}

// LEGADO — o lembrete diário das 11:00 NÃO é mais agendado (v5.8.0).
// Mantido apenas como referência de comportamento antigo.
// Envia a cobrança do dia. Protegida por estado em disco para NÃO repetir
// quando o serviço reinicia (deploy, queda, troca de hospedagem).
let cobrancaRunning = false;
async function runDailyCobranca(origem) {
  const hoje = todayBRT();
  if (cobrancaRunning) return;
  if (runtime.status !== "connected" || !runtime.sock) {
    log("[COBRANCA] Ignorada (" + origem + "): WhatsApp não conectado.");
    return;
  }
  if (readState().lastCobrancaDate === hoje) {
    log("[COBRANCA] Já executada hoje (" + hoje + "). Nada a fazer.");
    return;
  }

  cobrancaRunning = true;
  // Marca antes de enviar: garante que um reinício no meio não duplique mensagens.
  writeState({ lastCobrancaDate: hoje, lastCobrancaAt: new Date().toISOString(), lastCobrancaOrigem: origem });

  try {
    log("[COBRANCA] Iniciando envio do dia (" + origem + ")...");
    const lote = await callAgent({ acao: "cobranca_lote", hoje });
    if (!lote || lote.ok !== true) {
      if (lote && lote.erro) console.error(LOG_PREFIX, "[COBRANCA] Banco:", lote.erro);
      // Libera a data para tentar de novo na próxima checagem.
      writeState({ lastCobrancaDate: null });
      return;
    }

    const parcelas = Array.isArray(lote.parcelas) ? lote.parcelas : [];
    if (parcelas.length === 0) return;

    let enviados = 0;
    for (const p of parcelas) {
      const client = p.cliente || null;
      if (!client || !client.whatsapp) continue;
      const carne = p.carne || null;
      const phone = normalizeNumber(client.whatsapp);
      const mensagem = buildMessage(client.full_name || "Cliente", p.valor, p.vencimento, (carne && carne.link) || "");
      const resultado = await sendToPhone(phone, mensagem);
      if (resultado.ok) enviados += 1;
      await saveMessageRecord({
        client_id: client.id,
        parcela_id: p.id,
        cliente_nome: client.full_name,
        whatsapp: phone,
        mensagem: mensagem,
        status: resultado.ok ? "enviado" : "falhou",
        erro: resultado.error,
        tipo: "automatico",
      });
      await new Promise((r) => setTimeout(r, 2000));
    }
    writeState({ lastCobrancaEnviados: enviados });
    log("[COBRANCA] Finalizada. Enviadas: " + enviados + " de " + parcelas.length + ".");
  } catch (err) {
    console.error(LOG_PREFIX, "[COBRANCA] Erro:", err.message);
  } finally {
    cobrancaRunning = false;
  }
}

// Envia as mensagens que os atendentes humanos escrevem no painel.
// A fila vem do agente de IA, porque o servidor não tem permissão de leitura
// nessas tabelas — era isso que deixava as respostas presas em "pendente".
let pendingRunning = false;
async function sendPendingHumanMessages() {
  if (runtime.status !== "connected" || !runtime.sock || pendingRunning) return;
  pendingRunning = true;
  try {
    const fila = await callAgent({ acao: "pendentes", limite: 15 });
    const mensagens = (fila && Array.isArray(fila.mensagens)) ? fila.mensagens : [];
    if (mensagens.length === 0) return;

    for (const m of mensagens) {
      const resultado = await sendToPhone(m.whatsapp, m.mensagem);
      await confirmMessageStatus(m.id, resultado.ok ? "enviado" : "falhou", resultado.error);
      if (resultado.ok) runtime.humanSent += 1;
      await new Promise((r) => setTimeout(r, 1500));
    }
  } catch (err) {
    console.error(LOG_PREFIX, "Erro ao enviar mensagens humanas:", err.message);
  } finally {
    pendingRunning = false;
  }
}

// ───────────────────────────── Rotas ─────────────────────────────
function checkAuth(req, res, next) {
  if (req.headers["x-api-key"] !== API_KEY) {
    log("Pedido RECUSADO (chave de acesso diferente de " + req.path + ")");
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

// v5.3.0 — a permissão do banco não depende mais de nenhuma chave no servidor:
// quem executa as consultas é a função wpp-agente, com permissão total.
function permissoesBanco() {
  if (dbHealth.status === "ok") return "completa";
  if (String(dbHealth.status).indexOf("erro") === 0) return "limitada";
  return "verificando";
}

function statusPayload() {
  const state = readState();
  return {
    status: runtime.status,
    qr: runtime.qr,
    qr_em: runtime.qrEm,
    last_error: runtime.lastError,
    engine: "baileys",
    server_version: SERVER_VERSION,
    platform: PLATFORM,
    registered: isRegistered() || credsExist(),
    uptime: Math.round(process.uptime()),
    me: runtime.me,
    connected_at: runtime.connectedAt,
    last_message_at: runtime.lastMessageAt,
    messages_received: runtime.messagesReceived,
    messages_sent: runtime.messagesSent,
    human_sent: runtime.humanSent,
    reconnectAttempts: runtime.attempts,
    maxReconnect: MAX_RECONNECT,
    reconnects: runtime.reconnects,
    auth_dir: AUTH_DIR,
    auth_dir_origem: AUTH_DETECT.origem,
    auth_persistente: AUTH_PERSISTENT,
    // v6.8.0 — sessão guardada no Backend: sobrevive a reinício e deploy.
    sessao_backend: sessionBackupInfo.existe,
    sessao_backend_em: sessionBackupInfo.em,
    sessao_backend_erro: sessionBackupInfo.ultimoErro,
    volume_ok: credsExist(),
    db_key: "agente",
    last_cobranca: state.lastCobrancaDate || null,
    last_cobranca_at: state.lastCobrancaAt || null,
    last_precobranca_manha: state.lastPrecobrancaManha || null,
    last_precobranca_tarde: state.lastPrecobrancaTarde || null,
    hora_precobranca_manha: HORA_PRECOBRANCA_MANHA,
    hora_precobranca_tarde: HORA_PRECOBRANCA_TARDE,
    ultimo_pedido_conexao: runtime.lastConnectAt
      ? new Date(runtime.lastConnectAt).toISOString()
      : null,
    ultimo_pedido_origem: runtime.lastConnectOrigem || null,
    // v6.10.0 — pareamento por número.
    pareamento_codigo: runtime.pairing,
    pareamento_em: runtime.pairingEm,
    pareamento_expira_em: runtime.pairingExpiraEm,
    pareamento_erro: runtime.pairingErro,
    pareamento_numero: runtime.pairingPhone,
    pareamento_tentativas: runtime.pairingTentativas,
    // v6.15.0 — diagnóstico do último fechamento (o painel mostra ao usuário).
    desconexao_codigo: runtime.lastDisconnectCode,
    desconexao_motivo: runtime.lastDisconnectMotivo,
    versao_whatsapp_web: runtime.webVersion,
    // v6.16.0 — prova da negociação da versão (causa do 405).
    versao_whatsapp_web_origem: runtime.webVersionOrigem,
    tentativas_erro_405: runtime.erros405,
    assinatura_navegador: runtime.browserModo === 1 ? "alternativa" : "padrão",
    conversas_ativas: listarArquivosSessao().length,
    realinhamento_em: state.lastRealinhamentoAt || null,
    realinhamento_qtd: state.lastRealinhamentoQtd == null ? null : state.lastRealinhamentoQtd,
    today: todayBRT(),
  };
}

app.get("/", (req, res) => {
  res.json({
    ok: true,
    service: "Kairos WPP",
    version: SERVER_VERSION,
    engine: "baileys",
    platform: PLATFORM,
    status: runtime.status,
  });
});

// Saúde do banco fica em CACHE.
// IMPORTANTE: a verificação de saúde da hospedagem (Fly/Render) tem tempo
// limite. Se ela consultasse o banco a cada checagem, uma resposta lenta do
// banco estourava o limite, a máquina era considerada "doente", reiniciava,
// estourava de novo... e o site ficava fora do ar em loop ("Request failed").
// Por isso /api/health responde na hora, sem consultar nada externo.
const dbHealth = { status: "verificando", at: 0 };

async function probeDb() {
  try {
    const res = await withTimeout(callAgent({ acao: "probe" }), 8000, "Banco");
    if (!res) dbHealth.status = "offline";
    else dbHealth.status = res.ok ? "ok" : "erro: " + (res.erro || "sem resposta");
  } catch (e) {
    dbHealth.status = "offline";
  }
  dbHealth.at = Date.now();
  return dbHealth.status;
}

function healthPayload() {
  return {
    ok: true,
    version: SERVER_VERSION,
    platform: PLATFORM,
    status: runtime.status,
    uptime: Math.round(process.uptime()),
    registered: isRegistered() || credsExist(),
    volume_ok: credsExist(),
    auth_dir: AUTH_DIR,
    auth_persistente: AUTH_PERSISTENT,
    db: dbHealth.status,
    db_key: "agente",
    db_checked_at: dbHealth.at || null,
    last_cobranca: readState().lastCobrancaDate || null,
    today: todayBRT(),
  };
}

// Endpoint de monitoramento: responde SEMPRE na hora (é o que a hospedagem usa).
app.get("/api/health", (req, res) => {
  res.json(healthPayload());
});

// Diagnóstico profundo: consulta o banco de verdade. Usado pelo painel.
app.get("/api/health/deep", async (req, res) => {
  await probeDb();
  res.json(healthPayload());
});

app.get("/api/status", (req, res) => {
  res.json(statusPayload());
});

// Diagnóstico da configuração: diz em português o que está faltando.
// Não expõe nenhum valor de chave, só informa se cada uma está presente.
app.get("/api/diagnostico", (req, res) => {
  const avisos = [];
  if (!AUTH_PERSISTENT && !sessionBackupInfo.existe) {
    avisos.push(
      "A pasta da sessão não está em um disco persistente (" + AUTH_DIR + ") e ainda não há cópia no Backend. Conecte o WhatsApp uma vez para o backup ser criado."
    );
  }
  res.json({
    ok: avisos.length === 0,
    versao: SERVER_VERSION,
    plataforma: PLATFORM,
    url_publica: PUBLIC_URL || "(não detectada)",
    pasta_da_sessao: AUTH_DIR,
    pasta_origem: AUTH_DETECT.origem,
    pasta_persistente: AUTH_PERSISTENT,
    sessao_salva: credsExist(),
    sessao_no_backend: sessionBackupInfo.existe,
    sessao_no_backend_em: sessionBackupInfo.em,
    backup_erro: sessionBackupInfo.ultimoErro,
    permissoes_banco: permissoesBanco(),
    // v6.15.0 — prova do que aconteceu na última conexão.
    versao_whatsapp_web: runtime.webVersion,
    // v6.16.0 — de onde veio a versão e quantas tentativas de 405 já houve.
    versao_whatsapp_web_origem: runtime.webVersionOrigem,
    tentativas_erro_405: runtime.erros405,
    ultima_desconexao_codigo: runtime.lastDisconnectCode,
    ultima_desconexao_motivo: runtime.lastDisconnectMotivo,
    chaves_com_padrao: {
      WPP_API_KEY: !process.env.WPP_API_KEY,
      WPP_AGENT_SECRET: !process.env.WPP_AGENT_SECRET,
      SUPABASE_URL: !process.env.SUPABASE_URL,
    },
    avisos: avisos,
  });
});

app.post("/api/connect", checkAuth, async (req, res) => {
  // v6.19.0 — NÃO EXISTE MAIS CONEXÃO POR QR CODE.
  // Esta rota virou um apelido do pareamento por código: ela precisa do número
  // do WhatsApp e devolve (pelo status) o código de 8 dígitos. Assim nenhum
  // caminho do servidor abre uma sessão esperando leitura de QR.
  const body = req.body || {};
  const numero = normalizeNumber(body.whatsapp || body.numero || body.phone || "");
  runtime.lastConnectAt = Date.now();
  runtime.lastConnectOrigem = req.headers["x-forwarded-for"] || req.ip || "desconhecida";
  log("Pedido de conexão recebido do painel (modo código):", formatPhoneBR(numero));

  if (!numero) {
    const aviso =
      'Este servidor conecta apenas por código de pareamento. Envie o número do WhatsApp (com 55 e DDD) e toque em "Gerar código".';
    return res.status(400).json({ success: false, error: aviso, erro: aviso });
  }

  const resultado = await conectarPorNumero(numero, { novo: body.novo === true });
  if (!resultado.ok) {
    return res.status(400).json({ success: false, error: resultado.erro, erro: resultado.erro });
  }

  return res.json({
    success: true,
    pedindo: true,
    codigo: resultado.codigo || null,
    numero: resultado.numero,
    status: resultado.status,
    message:
      "Pedido recebido. O WhatsApp está preparando o código — ele aparece no painel em alguns segundos.",
  });
});

// v6.10.0 — CONECTAR DIGITANDO UM CÓDIGO (SEM CÂMERA / SEM QR).
// Recebe o número do WhatsApp da empresa e devolve o código de 8 dígitos que
// será digitado no celular. É o caminho que não depende da câmera.
app.post("/api/pairing", checkAuth, async (req, res) => {
  const body = req.body || {};
  const numero = normalizeNumber(body.whatsapp || body.numero || body.phone || "");
  runtime.lastConnectAt = Date.now();
  runtime.lastConnectOrigem = req.headers["x-forwarded-for"] || req.ip || "desconhecida";
  log("Pedido de pareamento por número recebido do painel:", formatPhoneBR(numero));

  if (!numero) {
    const aviso = "Informe o número do WhatsApp com DDI (55) e DDD.";
    return res.status(400).json({ success: false, error: aviso, erro: aviso });
  }

  const resultado = await conectarPorNumero(numero, { novo: body.novo === true });
  if (!resultado.ok) {
    return res.status(400).json({
      success: false,
      error: resultado.erro,
      erro: resultado.erro,
    });
  }

  // v6.14.0 — responde na hora e o código vem pelo /api/status.
  res.json({
    success: true,
    pedindo: true,
    codigo: resultado.codigo || null,
    numero: resultado.numero,
    status: resultado.status,
    message:
      "Pedido recebido. O WhatsApp está preparando o código — ele aparece aqui em alguns segundos, sem precisar clicar de novo.",
  });
});

app.post("/api/disconnect", checkAuth, async (req, res) => {
  await disconnect();
  res.json({ success: true, message: "WhatsApp desconectado" });
});

// Realinha as chaves de conversa SEM apagar a sessão (não pede QR Code).
// É o botão que resolve o balão "Aguardando mensagem" no celular do cliente.
app.post("/api/realinhar", checkAuth, async (req, res) => {
  const resultado = await realinharCriptografia();
  if (!resultado.ok) {
    return res.status(400).json({ success: false, error: resultado.erro });
  }
  res.json({
    success: true,
    sessoes_renovadas: resultado.sessoes,
    message:
      "Chaves de conversa renovadas. Nenhum QR Code é necessário e a conexão continua a mesma.",
  });
});

app.post("/api/reset", checkAuth, async (req, res) => {
  const limpo = clearAuthDir();
  // v6.8.0 — o backup no Backend também precisa sair, senão a sessão
  // antiga voltaria na próxima subida.
  await callAgent({ acao: "sessao_apagar" }).catch(() => {});
  sessionBackupInfo = { existe: false, em: null, ultimoErro: null };
  runtime.qrRenovacoes = 0;
  await resetSession();
  res.json({
    success: true,
    message: limpo
      ? 'Sessão apagada. Toque em "Gerar código" para conectar digitando o código de 8 dígitos.'
      : "Sessão não pôde ser apagada do disco. Tente novamente.",
  });
});

app.post("/api/send", checkAuth, async (req, res) => {
  const body = req.body || {};
  if (!body.whatsapp) return res.status(400).json({ success: false, error: "whatsapp é obrigatório" });
  if (runtime.status !== "connected" || !runtime.sock) {
    return res.status(400).json({ success: false, error: "WhatsApp não conectado" });
  }

  const phone = normalizeNumber(body.whatsapp);
  const nome = body.nome || "Cliente";
  const mensagem = body.mensagem || buildMessage(nome, body.valor, body.vencimento, body.link);

  const resultado = await sendToPhone(phone, mensagem);
  await saveMessageRecord({
    client_id: body.client_id,
    parcela_id: body.parcela_id,
    cliente_nome: nome,
    whatsapp: phone,
    mensagem: mensagem,
    status: resultado.ok ? "enviado" : "falhou",
    erro: resultado.error,
    tipo: "manual",
  });

  if (!resultado.ok) return res.status(400).json({ success: false, error: resultado.error });
  res.json({ success: true, message: "Enviado!" });
});

app.post("/api/send-bulk", checkAuth, async (req, res) => {
  const clientes = (req.body && req.body.clientes) || [];
  if (!Array.isArray(clientes) || clientes.length === 0) {
    return res.status(400).json({ success: false, error: "Lista vazia" });
  }
  if (runtime.status !== "connected" || !runtime.sock) {
    return res.status(400).json({ success: false, error: "WhatsApp não conectado" });
  }

  let enviados = 0;
  let falhas = 0;
  for (const c of clientes) {
    const phone = normalizeNumber(c.whatsapp);
    const nome = c.nome || "Cliente";
    const mensagem = c.mensagem || buildMessage(nome, c.valor, c.vencimento, c.link);
    const resultado = await sendToPhone(phone, mensagem);
    await saveMessageRecord({
      client_id: c.client_id,
      parcela_id: c.parcela_id,
      cliente_nome: nome,
      whatsapp: phone,
      mensagem: mensagem,
      status: resultado.ok ? "enviado" : "falhou",
      erro: resultado.error,
      tipo: "manual",
    });
    if (resultado.ok) enviados += 1;
    else falhas += 1;
    await new Promise((r) => setTimeout(r, 2000));
  }

  res.json({ success: true, total: clientes.length, enviados: enviados, falhas: falhas });
});

// Testa o aviso do administrador com dados de exemplo, sem mexer em nada.
app.post("/api/testar-aviso-admin", checkAuth, async (req, res) => {
  const body = req.body || {};
  const numero = normalizeNumber(body.whatsapp || body.numero || "");
  if (!numero) return res.status(400).json({ success: false, error: "Informe um número com DDD" });
  if (runtime.status !== "connected" || !runtime.sock) {
    return res.status(400).json({ success: false, error: "WhatsApp não conectado" });
  }

  const texto = fillTokens(body.mensagem || DEFAULT_ADMIN_ALERT, {
    nome: "Maria Silva (teste)",
    parcela: "3",
    produto: "Carnê Kairós",
    valor: formatCurrency(150),
    data: formatDateBR(todayBRT()),
    vencimento: formatDateBR(todayBRT()),
    whatsapp: "(11) 99999-8888",
    empresa: "Kairós",
  });

  const resultado = await sendToPhone(numero, texto);
  if (!resultado.ok) return res.status(400).json({ success: false, error: resultado.error });
  res.json({ success: true, message: "Aviso de teste enviado!" });
});

app.post("/api/sweep-confirmacoes", checkAuth, async (req, res) => {
  if (runtime.status !== "connected" || !runtime.sock) {
    return res.status(400).json({ success: false, error: "WhatsApp não conectado" });
  }
  await sendPaymentConfirmations();
  res.json({ success: true, message: "Verificação executada." });
});

// Dispara a pré-cobrança agora (botão "Enviar agora" do painel).
// v5.9.0 — responde NA HORA e envia em segundo plano: cada cliente espera de 5
// a 20 segundos, então uma fila de 10 clientes levaria minutos. Se o painel
// ficasse esperando a resposta, o tempo limite do proxy estouraria e mostraria
// erro mesmo com as mensagens saindo normalmente.
app.post("/api/sweep-precobrancas", checkAuth, async (req, res) => {
  if (runtime.status !== "connected" || !runtime.sock) {
    return res.status(400).json({ success: false, error: "WhatsApp não conectado" });
  }
  const body = req.body || {};
  const informado = String(body.turno || "").toLowerCase();
  const turno =
    informado === "tarde" || informado === "manha"
      ? informado
      : minutesNowBRT() >= HORA_PRECOBRANCA_TARDE * 60
      ? "tarde"
      : "manha";

  if (precobrancaRunning) {
    return res.json({
      success: true,
      emAndamento: true,
      turno: turno,
      message:
        "A pré-cobrança já está rodando agora. As mensagens saem uma a uma, com espera de 5 a 20 segundos entre cada cliente.",
    });
  }

  runPrecobranca(turno, { forcar: body.forcar !== false }).catch((err) => {
    console.error(LOG_PREFIX, "[PRECOBRANCA] Falha no disparo manual:", err.message);
  });

  res.json({
    success: true,
    inicio: true,
    turno: turno,
    message:
      "Pré-cobrança iniciada. Os envios saem um por vez, esperando de 5 a 20 segundos entre um cliente e o próximo — acompanhe em Avisos enviados.",
  });
});

// Envia uma mensagem de teste (usado pelo painel para validar a conexão).
app.post("/api/test", checkAuth, async (req, res) => {
  const phone = normalizeNumber((req.body && req.body.whatsapp) || "");
  if (!phone) return res.status(400).json({ success: false, error: "Informe um número com DDD" });
  if (runtime.status !== "connected" || !runtime.sock) {
    return res.status(400).json({ success: false, error: "WhatsApp não conectado" });
  }
  const texto =
    "✅ Teste do painel Kairós: seu WhatsApp está conectado e enviando mensagens corretamente.";
  const resultado = await sendToPhone(phone, texto);
  if (!resultado.ok) return res.status(400).json({ success: false, error: resultado.error });
  res.json({ success: true, message: "Mensagem de teste enviada!" });
});

// ───────────────────────────── Tarefas periódicas ─────────────────────────────
// PRÉ-COBRANÇA AUTOMÁTICA (v5.8.0)
// 07:00 → 5 dias antes, 2 dias antes e no dia do vencimento.
// 16:00 → segundo aviso do dia do vencimento.
// Sempre só para parcelas EM ABERTO e sem repetir etapa já enviada.
cron.schedule(
  "0 " + HORA_PRECOBRANCA_MANHA + " * * *",
  () => {
    runPrecobranca("manha").catch(() => {});
  },
  { timezone: "America/Sao_Paulo" }
);

cron.schedule(
  "0 " + HORA_PRECOBRANCA_TARDE + " * * *",
  () => {
    runPrecobranca("tarde").catch(() => {});
  },
  { timezone: "America/Sao_Paulo" }
);

// v6.9.1 — GUARDA DE SEGURANÇA CONTRA CONEXÃO TRAVADA.
// Se uma tentativa de conexão ficar presa por mais de 60 segundos (rede da
// hospedagem, download da versão do WhatsApp Web), liberamos a trava para o
// próximo pedido do painel conseguir criar um socket novo e emitir o QR.
setInterval(() => {
  if (runtime.starting && connectInicio && Date.now() - connectInicio > 60000) {
    log("Guarda de segurança: a conexão estava travada há mais de 60s. Liberando para uma nova tentativa.");
    runtime.starting = false;
    connectInicio = 0;
    if (runtime.status === "connecting" && !runtime.qr) {
      runtime.status = "disconnected";
      setError("A conexão travou. Gerando um novo QR Code...");
    }
  }
}, 15000);

setInterval(sendPendingHumanMessages, 5000);
// v6.7.0 — a cada 10 segundos verifica se alguma conversa deve voltar para a IA.
setInterval(processarRetomadas, 10000);
setInterval(sendPaymentConfirmations, 8000);
// Mantém o diagnóstico de banco atualizado (o /api/health só devolve o cache).
setInterval(() => {
  probeDb().catch(() => {});
}, 60000);

// Rede de segurança: a cada 10 minutos confere se a pré-cobrança do turno
// já saiu. Cobre o caso de o serviço estar reiniciando no horário marcado, de
// o WhatsApp estar desconectado naquele minuto ou de qualquer falha no envio —
// como a marca do dia só é gravada depois que a varredura termina, a rotina
// simplesmente refaz o turno até conseguir.
setInterval(() => {
  checarPrecobrancasPendentes("verificacao");
}, 10 * 60 * 1000);

// Mantém o serviço acordado. Em hospedagens "always-on" isso é dispensável,
// mas não custa nada e protege contra planos que hibernam por inatividade.
if (PUBLIC_URL) {
  setInterval(() => {
    fetch(PUBLIC_URL.replace(/\/+$/, "") + "/api/health").catch(() => {
      /* ignora */
    });
  }, 2 * 60 * 1000);
  log("Keep-alive ativo:", PUBLIC_URL);
} else {
  log("Keep-alive inativo (sem URL pública detectada). Defina WPP_PUBLIC_URL se precisar.");
}

// Desligamento limpo: salva a sessão antes de morrer. Sem isso, um deploy
// poderia corromper o arquivo de credenciais e derrubar a conexão.
let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  log("Recebido " + signal + ". Encerrando com segurança...");
  runtime.manualStop = true;
  try {
    if (runtime.sock) runtime.sock.end(undefined);
  } catch (e) {
    /* ignora */
  }
  writeState({ lastShutdown: new Date().toISOString(), lastShutdownSignal: signal });
  setTimeout(() => process.exit(0), 1500);
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// Qualquer rota /api que não exista responde em JSON e deixa rastro no log.
// Antes, uma rota errada devolvia a página HTML 404 do Express e o painel
// mostrava "falha de comunicação" sem dizer nada de útil.
app.use((req, res) => {
  if (String(req.path || "").indexOf("/api") === 0) {
    log("Rota não encontrada:", req.method, req.path);
    return res.status(404).json({ error: "Rota não encontrada: " + req.path });
  }
  return res.status(404).json({ error: "Não encontrado" });
});

// Rede de segurança: escuta também nas portas alternativas (8080/3001).
// Assim a checagem de saúde da hospedagem acerta a porta em qualquer cenário.
FALLBACK_PORTS.forEach((porta) => {
  try {
    const extra = app.listen(porta, "0.0.0.0", () => {
      log("Escutando também na porta " + porta + " (compatibilidade)");
    });
    extra.on("error", (err) => {
      log("Porta " + porta + " indisponível: " + err.message);
    });
  } catch (e) {
    /* ignora */
  }
});

app.listen(PORT, "0.0.0.0", () => {
  log("Servidor Kairós WPP v" + SERVER_VERSION + " na porta " + PORT);
  log("Plataforma:", PLATFORM);
  log(
    "Portas extras (compatibilidade):",
    FALLBACK_PORTS.length === 0 ? "nenhuma (Render exige porta única)" : FALLBACK_PORTS.join(", ")
  );
  log("Pasta da sessão:", AUTH_DIR, "(" + AUTH_DETECT.origem + ")");
  log("Disco persistente:", AUTH_PERSISTENT ? "SIM" : "NÃO — usa a sessão salva no Backend");
  log("Credenciais salvas:", credsExist() ? "sim" : "não (vai precisar de QR Code)");
  log("Banco: via função wpp-agente (permissão completa, sem chave secreta no servidor)");

  // Primeira checagem do banco em segundo plano (não trava a subida).
  probeDb().catch(() => {});

  // v6.8.0 — RESTAURA E RECONECTA SOZINHO.
  // Antes, sem disco persistente a sessão sumia a cada reinício e o WhatsApp
  // só voltava se alguém escaneasse o QR Code de novo. Agora a sessão vem do
  // Backend e a conexão se restabelece sozinha na subida.
  (async () => {
    if (!credsExist()) {
      await restaurarSessaoDoBackend();
    }
    log("Credenciais salvas:", credsExist() ? "sim" : "não (vai precisar de QR Code)");
    if (!credsExist()) return;
    // v5.4.0 — primeira subida desta versão: renova as chaves de conversa uma
    // única vez. É isso que destrava o balão "Aguardando mensagem" que já
    // ficou preso nos celulares dos clientes com a sessão antiga.
    const estadoAtual = readState();
    if (estadoAtual.realinhamento !== REALIGN_MARK) {
      const removidos = limparSessoesDeConversa();
      writeState({
        realinhamento: REALIGN_MARK,
        lastRealinhamentoAt: new Date().toISOString(),
        lastRealinhamentoQtd: removidos,
      });
      log("Chaves de conversa renovadas automaticamente (" + removidos + " arquivos).");
    }
    runtime.manualStop = false;
    connect();
  })().catch((e) => {
    console.error(LOG_PREFIX, "Falha ao restaurar a sessão na subida:", e && e.message);
  });

  // Se o serviço estava fora do ar no horário da pré-cobrança, recupera agora.
  setTimeout(() => {
    checarPrecobrancasPendentes("inicializacao");
  }, 20000);
});