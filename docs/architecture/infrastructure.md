# CareerMatch infrastructure

## Current

Local development runs npm workspaces for the Vite app and Express API, with PostgreSQL 16 in Docker Compose, and the repository has no Terraform, GitHub Actions, Cloud Run, or other GCP runtime.

```mermaid
flowchart LR
  Dev["Developer machine"]
  NPM["npm workspaces"]
  Vite["Vite :5173"]
  Express["Express :3001"]
  Compose["Docker Compose"]
  PG["PostgreSQL 16"]

  Dev --> NPM
  NPM --> Vite
  NPM --> Express
  Dev --> Compose
  Compose --> PG
  Express --> PG
```

## Target

Cost-optimized GCP with a $30/month budget target uses separate `us-central1` dev and prod projects, three Cloud Run services with Direct VPC egress for all traffic, Private Service Access, Private Google Access, Cloud NAT, private Cloud SQL with bounded pools, backups, PITR, and configurable regional HA, private GCS and CDN, Pub/Sub, Transcoder API, Secret Manager, and Artifact Registry, defers Redis, invokes the worker through authenticated Pub/Sub, keeps Next.js Auth0 login, encrypted cookies, internal NestJS ingress without Cloud Run invoker IAM, Auth0 M2M, and ES256 user JWTs from `authentication.md`, provisions reusable Terraform modules with separate remote state only after cost validation and with expensive resources configurable, and delivers through GitHub Actions with WIF on feature branches to `dev` to `main`, automatic dev deploys, approved prod artifact promotion, dedicated migration jobs, canary rollouts, OpenTelemetry on GCP, local Docker Compose plus npm workspaces, and no PR preview environments.

```mermaid
flowchart TB
  Browser["Browser"]
  Auth0["Auth0"]
  LB["HTTPS load balancer"]

  subgraph CICD["CI/CD"]
    Feature["Feature branches"]
    DevBranch["dev"]
    Main["main"]
    GHA["GitHub Actions + WIF"]
    Migrate["Automatic migration jobs"]
    Promote["Approved prod artifact promotion"]
  end

  subgraph Provision["Terraform provisioning"]
    TF["Reusable modules<br/>separate remote state<br/>cost validation"]
  end

  subgraph DevProj["Isolated dev project<br/>us-central1"]
    DevRuntime["Same runtime topology as prod"]
  end

  subgraph ProdProj["Isolated prod project<br/>us-central1"]
    Web["Cloud Run Next.js<br/>Direct VPC egress"]
    API["Cloud Run NestJS<br/>internal ingress<br/>no invoker IAM"]
    Worker["Cloud Run worker<br/>Direct VPC egress<br/>invoker IAM"]
    Redis["Optional Redis<br/>deferred"]

    subgraph VPC["Customer VPC"]
      Egress["Direct VPC egress<br/>all traffic"]
      PGA["Private Google Access"]
      NAT["Cloud NAT"]
      PSA["Private Service Access"]
    end

    subgraph Producer["Google-managed producer network"]
      SQL["Private Cloud SQL<br/>bounded pools, backups, PITR<br/>configurable regional HA"]
    end

    Raw["Private raw GCS"]
    Approved["Private approved GCS"]
    CDN["Private CDN"]
    PubSub["Pub/Sub"]
    Transcoder["Transcoder API"]
    SM["Secret Manager"]
    AR["Artifact Registry"]
  end

  Browser --> LB
  Browser --> Auth0
  LB --> Web
  Web --> Auth0
  Web -->|"Direct VPC egress + Auth0 M2M + ES256 user JWT"| API
  Web --> Egress
  API --> Egress
  Worker --> Egress
  Egress --> PSA
  PSA --> SQL
  API --> SQL
  Browser -->|"direct resumable upload"| Raw
  Raw -->|"object finalization"| PubSub
  Transcoder -->|"job completion"| PubSub
  PubSub -->|"authenticated invoker IAM"| Worker
  Worker -->|"Auth0 M2M status updates"| API
  Worker --> Transcoder
  Transcoder -->|"read raw media"| Raw
  Transcoder --> Approved
  Browser -->|"signed cookies"| CDN
  CDN --> Approved
  API --> Raw
  API --> Approved
  Web --> SM
  API --> SM
  Worker --> SM
  API -.-> Redis
  Web -.-> Redis

  TF --> DevProj
  TF --> ProdProj
  Feature --> DevBranch
  DevBranch -->|"automatic deploy"| GHA
  DevBranch --> Main
  Main --> Promote
  GHA --> AR
  GHA --> Migrate
  Promote --> AR
  Migrate --> SQL
```
