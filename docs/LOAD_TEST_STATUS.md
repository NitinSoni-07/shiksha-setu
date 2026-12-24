# Load test status

**Status: NOT RUN. No 10,000-concurrent-user capacity claim is made.**

The k6 scenario in `tests/load.js` is configured to ramp to 10,000 virtual users and exercise the homepage, reference-data endpoint, teacher search and optionally teacher detail. Thresholds are configured for p95/p99 response time and request failures.

It has not been executed in this environment. No production-like deployment, realistic data volume, distributed load generators, or measured results were available. A single generator/IP is not representative and will encounter the platform's per-IP rate limiter.

Before making a capacity claim, run distributed ramp-up, steady-state, spike and recovery tests for browsing, search, authentication, registration, enquiry creation and admin operations. Record p50/p95/p99 latency, throughput, 4xx/5xx/429 rates, CPU, memory, DB pool usage, slow queries, Redis metrics and recovery time. Attach raw k6 output and infrastructure graphs to the release record.
