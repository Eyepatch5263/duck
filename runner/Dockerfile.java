# syntax=docker/dockerfile:1
FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive \
    JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 \
    RUNNER_LANG="java" \
    PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       ca-certificates openjdk-21-jdk-headless python3 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 --shell /usr/sbin/nologin runner

WORKDIR /judge
COPY evaluator/ /judge/evaluator/
COPY public/ /judge/public/
COPY runner/aggregator.py /judge/aggregator.py
COPY runner/run_job.py /judge/run_job.py
COPY runner/server.py /judge/server.py

RUN chmod +x /judge/run_job.py /judge/server.py \
    && chown -R runner:runner /judge

USER runner
ENTRYPOINT ["python3", "/judge/server.py"]
