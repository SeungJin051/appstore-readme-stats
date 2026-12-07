# Security Policy

## Architecture & Scope

`appstore-readme-stats` is a stateless, zero-server GitHub Action and static web playground:

- No backend server, database, telemetry, or App Store Connect `.p8` private keys are used.
- The Action only queries Apple's public iTunes Lookup API and `mzstatic.com` artwork URLs, writes static SVGs, and pushes them to `target_branch` using the repository's `GITHUB_TOKEN` (injected via `GIT_CONFIG_*` HTTP Authorization header, never persisted in `.git/config` or command-line arguments).

## Supported Versions

| Version | Supported |
| :------ | :-------- |
| `v1.x`  | Yes       |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities (such as token leakage, SVG/XML injection, or workflow YAML injection).

Instead, report privately via [GitHub Security Advisories](https://github.com/SeungJin051/appstore-readme-stats/security/advisories/new) with:

- A clear description of the issue and affected file/line
- Reproduction steps or a minimal proof of concept
- Any suggested mitigation

You will receive an acknowledgement within 72 hours.
