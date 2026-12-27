# harvtech-site

Source for [HarvTech.co.uk](https://harvtech.co.uk) — a portfolio site showcasing secure Azure platform engineering for AI and data workloads.

## Architecture

- Static site (placeholder HTML now, Astro later) hosted on Azure Storage `$web`
- Infrastructure as code: Terraform, state in Azure Storage backend
- CI/CD: GitHub Actions, federated to Azure via OIDC (no stored secrets)
- Coming next: Azure Front Door + WAF, custom domain, Astro build pipeline

## Repo layout

| Path | Purpose | State key |
|------|---------|-----------|
| `bootstrap/` | One-off shell script + docs for the manually-managed platform layer (state SA, Entra app, federated creds) | — |
| `infra/` | Terraform for the site's Azure resources (RG, storage, Front Door, WAF) | `site.tfstate` |
| `dns/` | Terraform for the `harvtech.co.uk` DNS zone + records | `dns.tfstate` |
| `site/` | Static site content (currently placeholder HTML) | — |
| `.github/workflows/` | CI/CD pipeline | — |

All Terraform state lives in `stplatformtfstateuks01` (`rg-platform-prd-uks-01`).
Application stacks consume the platform layer; the platform layer itself is
maintained out of band — see [`bootstrap/README.md`](bootstrap/README.md).

## Pipeline security

Two workflows run on every push, PR, and daily on a schedule:

- **`deploy.yml`** — `terraform plan/apply` for both stacks, then upload site content
- **`security.yml`** — three scanners running in parallel, all emitting SARIF into the [Security tab](https://github.com/HarvtechUK/harvtech-site/security/code-scanning):
  - **Checkov** — IaC policy and misconfiguration
  - **Trivy** — IaC misconfig from a different ruleset (deliberate overlap with Checkov; disagreements between them tend to surface findings worth investigating)
  - **tflint** + `tflint-ruleset-azurerm` — Terraform linting, dead-code detection, Azure SKU validation

All three start in soft-fail mode so we get visibility on what's there before we decide what to enforce. Deliberate suppressions live in `.checkov.yaml` / `.tflint.hcl` with a one-line reason for each, so the trade-offs are reviewable.

Security updates:

- **Flaws in packages**: GitHub raises an alert, and a pull request where it can, as soon as one is known. Covers the site's npm packages and the portal's Python packages.
- **Portal container**: its base image is checked for a newer build every weekday, and the finished image is scanned daily (`portal-watch.yml`), which opens an issue if a fix is waiting.
- **Pipeline tools**: every GitHub Action is fixed to an exact commit, so new code only runs here once its update is merged. Only the jobs that deploy or run Terraform against Azure can sign in to it.
- **Everything else**: Dependabot suggests routine updates weekly for packages, GitHub Actions and Terraform providers (`/.github/dependabot.yml`).

## Branching and merge policy

`main` is the only long-lived branch and is protected. All changes land via pull request — no direct pushes (admin bypass exists for emergencies but should be rare and reviewable in audit log).

**Required to merge a PR into `main`:**

- All six CI jobs pass: `Terraform site`, `Terraform DNS`, `Checkov (IaC policy)`, `Trivy (IaC misconfig)`, `tflint (infra)`, `tflint (dns)`
- Branch is up to date with `main` (strict mode)
- All review conversations resolved
- Linear history (squash or rebase merge only — no merge commits)

`CODEOWNERS` declares review ownership; for a solo project `@HarvtechUK` owns everything by default.

Stale approvals are dismissed on new commits, and force-pushes / deletions of `main` are blocked outright. Auto-merge is enabled at the repo level so Dependabot PRs (and any human PR with `gh pr merge --auto`) merge as soon as CI is green.

## Deploy

Pushes to `main` run `terraform apply` and upload `site/` to the storage account.
