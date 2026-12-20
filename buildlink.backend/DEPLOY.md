# Deploy JengaLink 24/7 on a free always-on server

This keeps the application exactly as it is — same SQLite data, uploads, backups, and
Cloudflare Tunnel/domain (`https://getjengalink.co.ke`) — but moves it off your computer
onto a server that stays on. No application rewrite is needed.

## Free hosting choice

**Oracle Cloud "Always Free" is the practical free option.** Its free resources do not
expire and include an ARM VM (currently 2 OCPUs / 12 GB total), 200 GB of disk, and 10 TB
monthly outbound transfer. A card is required to sign up, but staying inside the Always
Free limits costs nothing. Create the VM in your **home region** — you cannot change it later.

Other "free" options that don't work as well here:

- **Google Cloud e2-micro**: the VM is free, but the public IPv4 address is billed
  separately (~$3.65/month) and only 1 GB of egress is free.
- **AWS/Azure**: free for 12 months, not forever.
- **Vercel / Render free tiers**: no persistent disk or sleeping services — not suitable.
- **Oracle capacity**: if you get "out of host capacity" when creating the ARM VM, try a
  different availability domain or retry later. Also note Oracle may reclaim long-idle
  Always Free VMs, so keep off-site backups (step 9).

What we'll use:

- Oracle Linux/Ubuntu 24.04 ARM VM (`VM.Standard.A1.Flex`)
- Docker Engine + Compose plugin
- Your two existing **private** GitHub repos as the code source
- Cloudflare Tunnel for HTTPS, so **no inbound ports** need to be opened

---

## 1. Create the free VM

1. Sign up at <https://www.oracle.com/cloud/free/>. Choose your home region carefully.
2. In the console: **Compute → Instances → Create instance**.
3. Name it `jengalink`.
4. Image: **Ubuntu 24.04** (the `aarch64` / Always Free eligible image).
5. Shape: **VM.Standard.A1.Flex**. Set 1 or 2 OCPUs and up to 12 GB RAM (whatever your
   console allows). 1 OCPU / 6 GB is already plenty for this site.
6. Keep the default boot volume (50 GB, inside the free 200 GB allowance).
7. Download the SSH private key when prompted; note the public IP.

You don't need to open any extra ports — Cloudflare Tunnel is outbound-only. SSH (22) is
open by default in Oracle's security list.

## 2. Install Docker on the VM

SSH in as `ubuntu` with the downloaded key:

```bash
sudo apt update && sudo apt -y upgrade
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
sudo apt -y install git
newgrp docker
docker --version && docker compose version
```

## 3. Clone your private repos

Create a GitHub Personal Access Token with read access to your private repos (GitHub →
Settings → Developer settings → Personal access tokens). When Git asks for a password,
paste the token.

```bash
sudo mkdir -p /srv/jengalink
sudo git clone https://github.com/<YOUR_GITHUB_USERNAME>/buildlink.backend.git \
  /srv/jengalink/buildlink.backend
sudo git clone https://github.com/<YOUR_GITHUB_USERNAME>/buildlink.frontend.git \
  /srv/jengalink/buildlink.frontend
```

Recreate the build-context filter at the parent folder (it isn't tracked in git):

```bash
cat > /srv/jengalink/.dockerignore <<'EOF'
**/.git
**/node_modules
**/.DS_Store
**/*.log
**/.env
**/.env.*
**/data/*
!**/data/kenya-locations.json
!**/data/kenya-locations-LICENSE.txt
!**/data/tanzania-locations.json
!**/data/tanzania-locations-LICENSE.txt
EOF
```

## 4. Tunnel credentials and `.env`

Copy the Cloudflare credentials file from Windows (PowerShell):

```powershell
scp "$env:USERPROFILE\.cloudflared\<TUNNEL_ID>.json" `
    <USER>@<VPS_IP>:/tmp/credentials.json
```

On the VM:

```bash
sudo mkdir -p /srv/jengalink/buildlink.backend/cloudflared-creds
sudo cp /tmp/credentials.json \
  /srv/jengalink/buildlink.backend/cloudflared-creds/<TUNNEL_ID>.json
sudo chmod 644 /srv/jengalink/buildlink.backend/cloudflared-creds/*.json

cd /srv/jengalink/buildlink.backend
sudo cp .env.production.example .env
sudo nano .env
```

Keep these values:

```dotenv
PORT=3000
HOST_IP=127.0.0.1
NODE_ENV=production
CLOUDFLARE_DIR=/srv/jengalink/buildlink.backend/cloudflared-creds
CLOUDFLARE_TUNNEL_ID=<TUNNEL_ID>
```

- **Restoring your data:** leave `ADMIN_EMAIL` / `ADMIN_PASSWORD` commented out. The admin
  account is already in the database; a mismatched admin email makes the server refuse to start.
- **Starting empty:** set both values before first start, sign in once, then remove them
  and recreate the containers.

Never commit `.env` or the credentials JSON.

## 5. Move your data to the VM (recommended)

On Windows, run the export helper (it briefly stops the local Docker stack):

```powershell
powershell -File C:\Projects\Buildlinks\buildlink.backend\deploy\export-data.ps1
scp -r "$env:TEMP\jengalink-seed" ubuntu@VPS_IP:/tmp/jengalink-seed
```

On the VM:

```bash
sudo mkdir -p /srv/jengalink/data /srv/jengalink/backups
sudo cp -a /tmp/jengalink-seed/. /srv/jengalink/data/
sudo chown -R 1000:1000 /srv/jengalink/data /srv/jengalink/backups
```

Skip this section to start with an empty site.

## 6. Start the stack

```bash
cd /srv/jengalink/buildlink.backend
sudo docker compose \
  -f docker-compose.yml \
  -f docker-compose.prod.yml \
  -f docker-compose.tunnel.yml \
  up -d --build
```

Verify:

```bash
sudo docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.tunnel.yml ps
curl http://127.0.0.1:3000/api/health
curl https://getjengalink.co.ke/api/health
```

Both should return `{"status":"ok"}`. DNS for `getjengalink.co.ke` does **not** change —
it already points at the Cloudflare Tunnel, which now runs on the VM.

## 7. Turn off the local copy

Once the VM is verified, stop the local stack so only one tunnel serves the domain.
As Administrator on Windows:

```powershell
Disable-ScheduledTask -TaskName 'JengaLink'
cd C:\Projects\Buildlinks\buildlink.backend
docker compose -f docker-compose.yml -f docker-compose.tunnel.yml down
```

Your machine no longer runs anything for the site.

## 8. Backups off the VM

The app writes SQLite snapshots plus matching `.assets` folders to
`/srv/jengalink/backups` and keeps the newest 14. Copy them off the machine, e.g.:

```bash
sudo crontab -e
# add:
0 3 * * * /usr/bin/rsync -az /srv/jengalink/backups/ backupuser@offsite:/backups/jengalink/
```

`rclone` to S3/R2 works too. Test a restore periodically — Oracle can reclaim long-idle VMs.

## 9. Updates

```bash
sudo git -C /srv/jengalink/buildlink.backend pull
sudo git -C /srv/jengalink/buildlink.frontend pull
cd /srv/jengalink/buildlink.backend
sudo docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.tunnel.yml up -d --build
```

Database and uploads live outside the images, so they survive rebuilds.

---

## Fly.io instead?

Fly.io can run the same Dockerfile with a persistent volume and provides HTTPS + a public
hostname, but it needs a `fly.toml`, secrets, a volume, and a DNS change; the Cloudflare
Tunnel container is not used there. The free Oracle VM above is the cheaper fit for this project.
