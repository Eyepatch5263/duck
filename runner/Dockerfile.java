# syntax=docker/dockerfile:1
FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive \
    JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 \
    MAVEN_OPTS="-Dmaven.repo.local=/opt/m2" \
    MAVEN_REPO_LOCAL="/opt/m2" \
    RUNNER_LANG="java" \
    PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       ca-certificates maven openjdk-21-jdk-headless python3 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 --shell /usr/sbin/nologin runner

WORKDIR /judge
COPY judge /judge/judge
COPY pom.xml /judge/pom.xml
COPY src/ /judge/src/
COPY evaluator/v1.cases /judge/evaluator/v1.cases
COPY evaluator/reference/ /judge/evaluator/reference/
COPY public/wallet/v1/java/ /judge/public/wallet/v1/java/
COPY runner/run_job.py /judge/run_job.py
COPY runner/server.py /judge/server.py

RUN chmod +x /judge/judge /judge/run_job.py /judge/server.py \
    && mkdir -p /opt/m2 /etc/maven \
    && printf '<settings xmlns="http://maven.apache.org/SETTINGS/1.0.0">\n  <localRepository>/opt/m2</localRepository>\n</settings>\n' > /etc/maven/settings.xml \
    && MAVEN_REPO_LOCAL="" python3 /judge/judge java reference \
    && printf '<settings xmlns="http://maven.apache.org/SETTINGS/1.0.0">\n  <localRepository>/opt/m2</localRepository>\n  <offline>true</offline>\n</settings>\n' > /etc/maven/settings.xml \
    && rm -rf /judge/target \
    && chown -R runner:runner /judge /opt/m2

USER runner
ENTRYPOINT ["python3", "/judge/server.py"]
