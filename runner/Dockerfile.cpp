# syntax=docker/dockerfile:1
FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive \
    RUNNER_LANG="cpp" \
    PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       build-essential cmake g++ libgtest-dev make python3 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 --shell /usr/sbin/nologin runner

WORKDIR /judge
COPY judge /judge/judge
COPY evaluator/v1.cases /judge/evaluator/v1.cases
COPY evaluator/cpp/ /judge/evaluator/cpp/
COPY public/wallet/v1/cpp/ /judge/public/wallet/v1/cpp/
COPY runner/run_job.py /judge/run_job.py
COPY runner/server.py /judge/server.py

RUN chmod +x /judge/judge /judge/run_job.py /judge/server.py \
    && chown -R runner:runner /judge

USER runner
ENTRYPOINT ["python3", "/judge/server.py"]
