# data-platform/

Terraform stack for the Azure data-platform showcase: a medallion-style data lake plus its closest neighbours.

## What's in here

| Service | Resource | What it demonstrates |
|---|---|---|
| **ADLS Gen2** | `module.datalake` (modules/storage-account) + 3 containers (`raw`, `cleansed`, `curated`) | Lakehouse foundation. Bronze/silver/gold medallion layout, HNS on. |
| **Cosmos DB** | `azurerm_cosmosdb_account.this` + database + container | OLTP / API-backing store. Free-tier discount claimed (1000 RU/s + 25 GB free for life). |
| **Data Factory** | `azurerm_data_factory.this` | Orchestrator stub — no pipelines yet, but the workspace exists and has a SystemAssigned identity pre-granted Storage Blob Data Reader on the datalake. |
| **Databricks workspace** | `azurerm_databricks_workspace.this` | Lakehouse compute layer. Premium SKU (Azure deprecated Standard for new workspaces in 2026), no clusters running. |

## Status: parked

Torn down since 2026-12-14 to keep costs down; the Terraform is the showcase. The pipeline only plans this stack on merges to `main`. To deploy it or tear it down: Actions > Data Platform > Run workflow on `main`, operation `apply` or `destroy`.

## Why this exists

Shows the IaC pattern for Azure data services I've worked with at prior contracts (Brit, Tokio Marine Kiln). The deployed resources are minimal stubs — what's interesting is the Terraform.

## State

- Backend: same Azure Storage as the other stacks
- State key: `data-platform.tfstate`

## Service principal

Uses the existing `sp-github-harvtech-site` (Contributor at subscription scope). No new SP needed — data-platform doesn't have any Microsoft Graph dependencies the way `identity/` does.

## Cost

| Item | Monthly |
|---|---|
| Databricks managed NAT gateway + its public IP | **~£28** |
| ADLS Gen2 storage account (empty) | ~£0.10 |
| Cosmos DB (free tier) | £0 |
| Data Factory (no pipeline runs) | £0 |
| Databricks workspace itself (no clusters) | £0 |
| **Total when deployed** | **~£28/mo** |
| **Total when parked** | **£0** |

Azure creates that NAT gateway in the workspace's managed resource group. Premium workspaces use secure cluster connectivity by default: cluster nodes get no public IPs and reach the Databricks control plane through the NAT gateway, which bills by the hour whether or not a cluster ever runs. The original estimate here missed it and said the workspace was free. Avoiding it means either giving cluster nodes public IPs (`no_public_ip = false`, a security step backwards) or VNet injection with your own egress, which costs the same. For a demo with no workloads, parking the stack is the right call.

If you spin up a Databricks cluster, that's where the real money lives. The IaC pattern is set; running workloads is a separate decision.

## Scaling

- New medallion layer: add an entry to `var.lakehouse_layers` in `env/prd.tfvars`
- New Cosmos database or container: add a map entry to `var.cosmos_databases`
- New environment: add `env/dev.tfvars` next to `prd.tfvars`, drive via the workflow's `TFVARS` env var

## What's deliberately NOT here

- **Synapse Analytics** — overlaps with Databricks. Picked Databricks for the CV-readability.
- **Microsoft Fabric** — no per-resource Terraform support yet and the only "free" path is a 60-day trial that expires. Captured in the wiki as prior-experience.
- **Stream Analytics** — streaming units cost £40+/month even idle.
- **Real pipelines / notebooks / queries** — would all add cost when they run. The IaC pattern is the demo; running workloads is a separate decision.
