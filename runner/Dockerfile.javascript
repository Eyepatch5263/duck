# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim

ENV RUNNER_LANG="javascript"

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 --shell /usr/sbin/nologin runner

WORKDIR /judge
COPY judge /judge/judge
COPY evaluator/v1.cases /judge/evaluator/v1.cases
COPY evaluator/javascript/ /judge/evaluator/javascript/
COPY public/wallet/v1/javascript/ /judge/public/wallet/v1/javascript/
COPY runner/run_job.py /judge/run_job.py
COPY runner/server.py /judge/server.py

RUN chmod +x /judge/judge /judge/run_job.py /judge/server.py \
    && chown -R runner:runner /judge

USER runner
ENTRYPOINT ["python3", "/judge/server.py"]
