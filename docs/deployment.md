# Deployment

Run the commands below from the repository root.

## Production deployment with Kamal

The production image includes the Vite build and Rails API. Rails serves `/`,
`/about`, and `/calendar/*` as frontend routes; `/time_slots` remains the JSON API.
Node is used only during the image build. The image automatically runs
`db:prepare` on startup. Demo seeds remain development-only.

Prepare local settings without contacting a host:

```sh
bin/deploy-init
```

Edit the generated `.env.deploy` using `.env.deploy.example` as the reference.
Every deployment setting is read from environment variables; explicitly exported
variables take precedence over the local file. The real env file is ignored by
Git and Docker. The committed `.kamal/secrets` contains environment references only.
`RAILS_MASTER_KEY` falls back to the local `server/config/master.key` if unset.
Quote env values containing spaces, `$`, or `#` using dotenv syntax.

Required for deployment: `DEPLOY_HOST`, `DEPLOY_DOMAIN`, `DEPLOY_IMAGE`,
`REGISTRY_USERNAME`, a registry token (env or 1Password), and the Rails master key.
Deployment now mirrors Projectile: host `192.255.132.114`, Docker Hub account
`naysayer10`, amd64, HTTPS, forwarded headers, database-backed jobs/cache, and the
same SMTP settings. This app uses domain `test.naysdemo.online`, service `md-test`,
image `naysayer10/md-test`, and volume `md_test_storage` to keep it separate from
Projectile. Its Rails master key remains its own.

`REGISTRY_SERVER=docker.io` selects Docker Hub. Set `KAMAL_REGISTRY_PASSWORD` to
an access token, or leave it empty to use Projectile's 1Password reference.
`REGISTRY_OP_ACCOUNT`, `REGISTRY_OP_VAULT`, and `REGISTRY_OP_ITEM` select that
reference. The registry credential is fetched only when a deployment command is
run, using the installed, authenticated `op` CLI. Local `deploy-check` does not
fetch credentials. The SMTP password is stored only in the ignored `.env.deploy`.
Never copy Projectile's Rails master key into this app.
Use `DEPLOY_ARCH=amd64` or `arm64` to match the Linux host; the lockfile supports both.
`DEPLOY_IMAGE` is the registry-relative name, e.g. `naysayer10/md-test` for Docker Hub.
`DEPLOY_SSH_USER` and `DEPLOY_SSH_PORT` configure SSH; authentication uses your SSH key/agent.
`DEPLOY_SSL=true` enables automatic HTTPS and configures Rails for TLS termination.
The domain must resolve to the host, with ports 80 and 443 accessible.
`DEPLOY_SSL=false` supports an initial HTTP deployment.

`DEPLOY_STORAGE_VOLUME` is the persistent Docker volume mounted at `/rails/storage`.
Keep its name stable across releases; SQLite and its WAL files live there. This
configuration targets one host. Moving to another host requires migrating the
volume, and backups should be configured before storing important data.
`APP_HTTP_PORT` is the internal Thruster listener; `APP_PORT` is the internal Puma
port. Kamal exposes public HTTP/HTTPS through its proxy, not these app ports.

Validate the configuration locally (without printing secrets or contacting a host):

```sh
bin/deploy-check
```

`DEPLOY_BUILD_CONTEXT=.` matches Projectile and builds the local working tree.
Unset it to build the committed Git tree instead. Review local changes before
running a deployment.

Once host details and credentials are filled in:

```sh
bin/deploy-setup  # First deployment: bootstrap Docker/proxy and deploy the app
bin/deploy        # Subsequent deployments
```

These commands perform a remote deployment. Until then, no server is required.
`bin/kamal` exposes other Kamal commands from the repository root. If using mise,
prefix these commands with `mise exec --`. Install gems first with
`cd server && bundle install` on a new checkout.

Build the same image locally from the repository root:

```sh
docker build -f server/Dockerfile -t time-slots .
docker run --rm -p 8080:80 --env RAILS_MASTER_KEY \
  --mount source=time-slots-local-storage,target=/rails/storage time-slots
```

Export `RAILS_MASTER_KEY` before running the container, then open
`http://localhost:8080/calendar`. Do not reuse the production storage volume for
local experiments. Build-time Ruby and Node versions can be changed with Docker
`--build-arg` or the corresponding env settings for Kamal.


The copied container hooks `/hooks/pre-backup` and `/hooks/post-restore` create
SQLite snapshots for ONCE-style backup/restore operations. Kamal does not schedule
or execute those hooks automatically; a host backup schedule is still needed.
The release workflow publishes tagged versions (`v*.*.*`) to this repository's GHCR
package for amd64 and arm64, matching Projectile. Kamal deployments use Docker Hub
unless `REGISTRY_SERVER` and `DEPLOY_IMAGE` are overridden.
