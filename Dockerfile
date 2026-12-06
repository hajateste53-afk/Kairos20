FROM node:20-slim
ENV NODE_ENV=production
WORKDIR /app

# O Baileys baixa uma dependência (libsignal) direto de um repositório Git.
# Sem o pacote "git" o npm falha com "spawn git ENOENT" durante o build.
RUN apt-get update \
  && apt-get install -y --no-install-recommends git ca-certificates python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

# Garante que dependências Git sejam baixadas por HTTPS (sem precisar de chave SSH).
RUN git config --global url."https://github.com/".insteadOf "git@github.com:"

# Copia tudo de uma vez. A organização vem logo abaixo: assim o container
# sobe mesmo quando os arquivos chegam dentro de uma pasta ou com o nome
# terminado em ".txt" (isso acontece no upload feito pelo site do GitHub).
COPY . /app

# ── v6.13.1 — ARRUMA A ESTRUTURA SOZINHO ────────────────────────────────
# Se o GitHub guardou os arquivos dentro de uma subpasta, o Dockerfile
# continua sendo encontrado (o Render aponta para ele), mas o Node não
# achava o index.js e o serviço caía com:
#   Error: Cannot find module '/app/index.js'
# Agora o build procura o servidor, copia para /app e só falha se o código
# realmente não tiver sido enviado — com uma mensagem clara em português.
RUN set -eux; \
    if [ ! -f /app/index.js ]; then \
      for nome in index package; do \
        if [ -f "/app/$nome.js.txt" ] && [ ! -f "/app/$nome.js" ]; then mv "/app/$nome.js.txt" "/app/$nome.js"; fi; \
        if [ -f "/app/$nome.json.txt" ] && [ ! -f "/app/$nome.json" ]; then mv "/app/$nome.json.txt" "/app/$nome.json"; fi; \
      done; \
      if [ ! -f /app/index.js ]; then \
        achado="$(find /app -maxdepth 4 -not -path '*/node_modules/*' -type f -name 'index.js*' | head -n 1 || true)"; \
        if [ -n "$achado" ]; then \
          pasta="$(dirname "$achado")"; \
          echo ">> Servidor encontrado em $pasta — copiando para /app"; \
          cp -a "$pasta"/. /app/; \
          if [ -f /app/index.js.txt ] && [ ! -f /app/index.js ]; then mv /app/index.js.txt /app/index.js; fi; \
          if [ -f /app/package.json.txt ] && [ ! -f /app/package.json ]; then mv /app/package.json.txt /app/package.json; fi; \
        fi; \
      fi; \
    fi; \
    if [ ! -f /app/package.json.txt ] && [ ! -f /app/package.json ]; then \
      achadoPkg="$(find /app -maxdepth 4 -not -path '*/node_modules/*' -type f -name 'package.json*' | head -n 1 || true)"; \
      if [ -n "$achadoPkg" ]; then cp -a "$(dirname "$achadoPkg")"/. /app/; fi; \
    fi; \
    if [ -f /app/package.json.txt ] && [ ! -f /app/package.json ]; then mv /app/package.json.txt /app/package.json; fi; \
    if [ ! -f /app/index.js ]; then \
      echo "──────────────────────────────────────────────────────────────"; \
      echo "  ERRO: o arquivo index.js nao esta no repositorio."; \
      echo "  O Render encontrou o Dockerfile, mas o codigo do servidor nao veio."; \
      echo ""; \
      echo "  O que fazer:"; \
      echo "  1. Baixe o .zip no painel (aba Conexao) e DESCOMPACTE."; \
      echo "  2. Envie os arquivos de DENTRO da pasta para a RAIZ do repositorio:"; \
      echo "     index.js, package.json, Dockerfile, render.yaml"; \
      echo "  3. Nao envie a pasta nem o .zip — o GitHub nao abre nenhum dos dois."; \
      echo "──────────────────────────────────────────────────────────────"; \
      exit 1; \
    fi; \
    if [ ! -f /app/package.json ]; then \
      echo "  ERRO: o arquivo package.json nao esta no repositorio."; \
      echo "  Envie o package.json para a RAIZ, junto com o index.js."; \
      exit 1; \
    fi; \
    ls -la /app

RUN npm install --omit=dev --no-audit --no-fund

# 8080 é a porta que o Render usa por padrão na checagem de saúde.
# 3001 fica exposta também para docker-compose/VPS.
EXPOSE 8080 3001
CMD ["node", "index.js"]