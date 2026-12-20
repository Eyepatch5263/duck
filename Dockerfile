# syntax=docker/dockerfile:1
# Multi-architecture manifest digest for the official Node 24 Bookworm slim image.
FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202

ARG JDTLS_VERSION=1.64.0
ARG GO_VERSION=1.27.5
ARG GOPLS_VERSION=v0.25.0
ARG PYRIGHT_VERSION=1.1.414
ARG DOTNET_SDK_VERSION=10.0.405
ARG ROSLYN_VERSION=5.13.0-1.26514.10

ENV DEBIAN_FRONTEND=noninteractive \
    JAVA_HOME=/opt/java \
    GOROOT=/usr/local/go \
    DOTNET_ROOT=/usr/share/dotnet \
    JDTLS_HOME=/opt/jdtls \
    JDTLS_PLUGINS=/opt/jdtls/plugins \
    ROSLYN_LANGUAGE_SERVER=/opt/roslyn/roslyn-language-server \
    NEXT_TELEMETRY_DISABLED=1 \
    PATH=/opt/roslyn:/usr/share/dotnet:/opt/java/bin:/usr/local/go/bin:/usr/local/bin:/usr/bin:/bin

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       build-essential ca-certificates clangd curl gzip libgcc-s1 libgssapi-krb5-2 \
       libicu72 libssl3 python3 python3-venv tar zlib1g \
    && rm -rf /var/lib/apt/lists/*

# Eclipse JDT Language Server
RUN set -eux; \
    mkdir -p /opt/jdtls; \
    curl -fSL \
        --http1.1 \
        --retry 5 \
        --retry-all-errors \
        --retry-delay 5 \
        --connect-timeout 30 \
        --max-time 600 \
        "https://download.eclipse.org/jdtls/milestones/${JDTLS_VERSION}/jdt-language-server-${JDTLS_VERSION}-202612071418.tar.gz" \
        -o /tmp/jdtls.tar.gz; \
    echo '3621cbc4649c676873676bfde8bcf07bf3ed08da19e04bd98ab8aff5debdf6fd  /tmp/jdtls.tar.gz' \
        | sha256sum -c -; \
    tar -xzf /tmp/jdtls.tar.gz -C /opt/jdtls; \
    rm /tmp/jdtls.tar.gz

# Eclipse Temurin JDK
RUN set -eux; \
    mkdir -p /opt/java; \
    curl -fSL \
        --http1.1 \
        --retry 5 \
        --retry-all-errors \
        --retry-delay 5 \
        --connect-timeout 30 \
        --max-time 600 \
        "https://github.com/adoptium/temurin25-binaries/releases/download/jdk-25.0.5.1%2B2/OpenJDK25U-jdk_x64_linux_hotspot_25.0.5.1_2.tar.gz" \
        -o /tmp/temurin.tar.gz; \
    echo '760f91b22c3efc9bd1b64ff950598231be82928cc807e30691a0e7a2995a62c0  /tmp/temurin.tar.gz' \
        | sha256sum -c -; \
    tar -xzf /tmp/temurin.tar.gz \
        --strip-components=1 -C /opt/java; \
    rm /tmp/temurin.tar.gz

# Go toolchain checksum is from go.dev/dl; gopls is built from a pinned Go module release.
RUN set -eux; \
    curl -fsSL "https://go.dev/dl/go${GO_VERSION}.linux-amd64.tar.gz" -o /tmp/go.tar.gz; \
    echo '174b28eaedab04ef98bf14ee72d24122d14f66fcde618c76028b61d9f88fff91  /tmp/go.tar.gz' | sha256sum -c -; \
    tar -xzf /tmp/go.tar.gz -C /usr/local; \
    rm /tmp/go.tar.gz; \
    GOTOOLCHAIN=local GOBIN=/usr/local/bin go install "golang.org/x/tools/gopls@${GOPLS_VERSION}"; \
    gopls version

# Pyright supplies pyright-langserver; the fixed npm package version is installed globally.
RUN npm install --global --no-audit --no-fund "pyright@${PYRIGHT_VERSION}" \
    && pyright --version

# Microsoft-published SDK archive SHA-512, followed by the pinned Roslyn LSP prerelease tool.
RUN set -eux; \
    mkdir -p "${DOTNET_ROOT}" /opt/roslyn; \
    curl -fsSL "https://builds.dotnet.microsoft.com/dotnet/Sdk/${DOTNET_SDK_VERSION}/dotnet-sdk-${DOTNET_SDK_VERSION}-linux-x64.tar.gz" -o /tmp/dotnet-sdk.tar.gz; \
    echo '04194d97c08e371b9a91fa0617ad23dc6b228d3f7c776201c01af1433d569f95f3f30c88c6617c3bbc70f54eb8b4c4333a8b02bdb3ec80fb684dce54e2a37da5  /tmp/dotnet-sdk.tar.gz' | sha512sum -c -; \
    tar -xzf /tmp/dotnet-sdk.tar.gz -C "${DOTNET_ROOT}"; \
    rm /tmp/dotnet-sdk.tar.gz; \
    dotnet tool install --tool-path /opt/roslyn roslyn-language-server --version "${ROSLYN_VERSION}"; \
    chmod -R a+rX /opt/roslyn; \
    chmod a+rx /opt/roslyn/roslyn-language-server; \
    dotnet --version

RUN set -eux; \
    test -f /opt/jdtls/config_linux/config.ini; \
    test -n "$(find /opt/jdtls/plugins -maxdepth 1 -name 'org.eclipse.equinox.launcher_*.jar' -print -quit)"; \
    test -x /opt/roslyn/roslyn-language-server; \
    command -v javac; command -v go; command -v gopls; command -v pyright-langserver; \
    command -v clangd; command -v g++; command -v python3; command -v dotnet

WORKDIR /app/web
COPY --chown=node:node web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY --chown=node:node web/ ./
COPY --chown=node:node public/ /app/public/
RUN npm test && npm run check && npm run build \
    && mkdir -p /app/web/.next/cache/images \
    && chown -R node:node /app/web/.next

ENV NODE_ENV=production HOST=0.0.0.0 HOSTNAME=0.0.0.0 PORT=3000 BUILDROUND_MODE=live
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r => process.exit(r.status < 500 ? 0 : 1)).catch(() => process.exit(1))"
USER node
CMD ["npm", "start"]
