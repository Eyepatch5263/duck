# syntax=docker/dockerfile:1
# Dedicated isolated runner image for executing untrusted Digital Wallet v1 submissions.
# Runs with --network=none, --read-only, --cap-drop=ALL, and zero app secrets.
FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive \
    JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 \
    DOTNET_CLI_TELEMETRY_OPTOUT=1 \
    DOTNET_NOLOGO=1 \
    PATH=/usr/local/go/bin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       ca-certificates cmake curl g++ libgtest-dev maven openjdk-21-jdk-headless \
       python3 python3-pip python3-pytest tar \
    && rm -rf /var/lib/apt/lists/*

# Install Go 1.23
ARG GO_VERSION=1.23.6
RUN curl -fsSL "https://go.dev/dl/go${GO_VERSION}.linux-amd64.tar.gz" -o /tmp/go.tar.gz \
    && tar -xzf /tmp/go.tar.gz -C /usr/local \
    && rm /tmp/go.tar.gz

# Install .NET 8 SDK
RUN apt-get update \
    && apt-get install -y --no-install-recommends dotnet-sdk-8.0 \
    && rm -rf /var/lib/apt/lists/*

RUN useradd --create-home --uid 10001 --shell /usr/sbin/nologin runner

WORKDIR /judge
COPY judge /judge/judge
COPY pom.xml /judge/pom.xml
COPY evaluator/ /judge/evaluator/
COPY public/ /judge/public/
COPY src/ /judge/src/
COPY runner/run_job.py /judge/run_job.py
COPY runner/server.py /judge/server.py

RUN chmod +x /judge/judge /judge/run_job.py /judge/server.py \
    && mkdir -p /opt/m2 /etc/maven \
    && mvn -B -q -Dmaven.repo.local=/opt/m2 dependency:go-offline \
    && printf '<settings xmlns="http://maven.apache.org/SETTINGS/1.0.0">\n  <localRepository>/opt/m2</localRepository>\n  <offline>true</offline>\n</settings>\n' > /etc/maven/settings.xml \
    && python3 /judge/judge java reference > /dev/null || true \
    && rm -rf /judge/target \
    && chown -R runner:runner /judge /opt/m2

ENV MAVEN_OPTS="-Dmaven.repo.local=/opt/m2" \
    MAVEN_REPO_LOCAL="/opt/m2"
USER runner
ENTRYPOINT ["python3", "/judge/run_job.py"]
