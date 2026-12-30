---
name: build-journal
description: Record evidence, decisions, problems, aha moments, architecture choices, cost facts, and tips into docs/build-journal.md during Survive72 development for the Amplify Your Ideas competition.
---
# Build Journal Skill

Whenever any of the following events occurs while building **Survive72**, immediately append a dated entry to `docs/build-journal.md` (with Date/Time, Type, What Happened, Decision/Resolution, and Related Commit if available).

## Entry Types
- `evidence`: Installing or using the AWS Agent Toolkit Amplify skill (`aws-amplify`), including command and summary of output.
- `decision`: User approved specifications, UI/schema designs, or production deployments, or changed direction.
- `problem`: Errors, blockers, retries, or unexpected behavior.
- `aha`: Surprising insights, safety checks catching issues, or design breakthroughs.
- `architecture`: AWS services, database schema, RLS policies, or deployment setup decided or updated.
- `cost`: Plan limits, measured usage, rate-limiting strategy, or billing facts.
- `tip`: Helpful techniques or documentation insights for other Amplify Gen 3 builders.

## Strict Security Rule
- NEVER record secrets, passwords, API keys, personal home addresses, or access tokens in `docs/build-journal.md`.
