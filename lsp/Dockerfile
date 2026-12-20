# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202

ARG JDTLS_VERSION=1.64.0
ARG GO_VERSION=1.27.5
ARG GOPLS_VERSION=v0.25.0
ARG PYRIGHT_VERSION=1.1.414

ENV DEBIAN_FRONTEND=noninteractive \
    JAVA_HOME=/opt/java \
    GOROOT=/usr/local/go \
    JDTLS_HOME=/opt/jdtls \
    JDTLS_PLUGINS=/opt/jdtls/plugins \
    PATH=/opt/java/bin:/usr/local/go/bin:/usr/local/bin:/usr/bin:/bin

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       build-essential ca-certificates clangd curl gzip libgcc-s1 libgssapi-krb5-2 \
       libicu72 libssl3 python3 python3-venv tar zlib1g \
    && rm -rf /var/lib/apt/lists/*

# Eclipse JDT Language Server
RUN set -eux; \
    mkdir -p /opt/jdtls; \
    curl -fSL --http1.1 --retry 5 --retry-all-errors --retry-delay 5 --connect-timeout 30 --max-time 600 \
        "https://download.eclipse.org/jdtls/milestones/${JDTLS_VERSION}/jdt-language-server-${JDTLS_VERSION}-202612071418.tar.gz" \
        -o /tmp/jdtls.tar.gz; \
    echo '3621cbc4649c676873676bfde8bcf07bf3ed08da19e04bd98ab8aff5debdf6fd  /tmp/jdtls.tar.gz' | sha256sum -c -; \
    tar -xzf /tmp/jdtls.tar.gz -C /opt/jdtls; \
    rm /tmp/jdtls.tar.gz

# Eclipse Temurin JDK
RUN set -eux; \
    mkdir -p /opt/java; \
    curl -fSL --http1.1 --retry 5 --retry-all-errors --retry-delay 5 --connect-timeout 30 --max-time 600 \
        "https://github.com/adoptium/temurin25-binaries/releases/download/jdk-25.0.5.1%2B2/OpenJDK25U-jdk_x64_linux_hotspot_25.0.5.1_2.tar.gz" \
        -o /tmp/temurin.tar.gz; \
    echo '760f91b22c3efc9bd1b64ff950598231be82928cc807e30691a0e7a2995a62c0  /tmp/temurin.tar.gz' | sha256sum -c -; \
    tar -xzf /tmp/temurin.tar.gz --strip-components=1 -C /opt/java; \
    rm /tmp/temurin.tar.gz

# Go + gopls
RUN set -eux; \
    curl -fsSL "https://go.dev/dl/go${GO_VERSION}.linux-amd64.tar.gz" -o /tmp/go.tar.gz; \
    echo '174b28eaedab04ef98bf14ee72d24122d14f66fcde618c76028b61d9f88fff91  /tmp/go.tar.gz' | sha256sum -c -; \
    tar -xzf /tmp/go.tar.gz -C /usr/local; \
    rm /tmp/go.tar.gz; \
    GOTOOLCHAIN=local GOBIN=/usr/local/bin go install "golang.org/x/tools/gopls@${GOPLS_VERSION}"

# Pyright + TypeScript language server
RUN npm install --global --no-audit --no-fund "pyright@${PYRIGHT_VERSION}" typescript typescript-language-server

WORKDIR /app/lsp
COPY lsp/package.json ./
RUN npm install --no-audit --no-fund
COPY lsp/server.ts ./
COPY web/lib/lsp-sessions.ts web/lib/lsp-servers.ts web/lib/data.ts web/lib/problem-assets.ts ./lib/
COPY public/ /app/public/

ENV NODE_ENV=production HOST=0.0.0.0 PORT=4006
EXPOSE 4006
HEALTHCHECK --interval=15s --timeout=5s --retries=3 --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:4006/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
USER node
CMD ["npm", "start"]
