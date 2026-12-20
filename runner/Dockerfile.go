# syntax=docker/dockerfile:1
FROM golang:1.23-bookworm

ENV RUNNER_LANG="go" \
    GOTOOLCHAIN=local

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 --shell /usr/sbin/nologin runner

WORKDIR /judge
COPY judge /judge/judge
COPY evaluator/v1.cases /judge/evaluator/v1.cases
COPY evaluator/go/ /judge/evaluator/go/
COPY public/wallet/v1/go/ /judge/public/wallet/v1/go/
COPY runner/run_job.py /judge/run_job.py
COPY runner/server.py /judge/server.py

RUN chmod +x /judge/judge /judge/run_job.py /judge/server.py \
    && chown -R runner:runner /judge

USER runner
ENTRYPOINT ["python3", "/judge/server.py"]
