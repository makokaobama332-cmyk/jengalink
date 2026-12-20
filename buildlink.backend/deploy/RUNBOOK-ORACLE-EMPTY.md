# Runbook — JengaLink on Oracle Cloud (start empty)

Companion to `DEPLOY.md`, trimmed for a **fresh, empty** site on Oracle Cloud
Always Free. Tunnel ID: `5a6e8ef8-f1b2-4328-9d7e-96042580cce5`.

Domain stays `https://getjengalink.co.ke` — no DNS change. The tunnel is
outbound-only, so **do not open any inbound port except SSH (22)**.

## 0. Create the VM (Oracle console)

1. Sign up at <https://www.oracle.com/cloud/free/>; pick your **home region**.
2. Compute → Instances → Create instance.
3. Name: `jengalink`.
4. Image: **Ubuntu 24.04** (aarch64 / Always Free eligible).
5. Shape: **VM.Standard.A1.Flex**, 1–2 OCPU, 6–12 GB RAM.
6. Keep the 50 GB boot volume.
7. Download the **SSH private key**; note the **public IP**.

If you see "out of host capacity", retry later or pick another availability
domain — the Always Free ARM pool is often full.

## 1. Base packages

```bash
ssh -i <PATH_TO_KEY> ubuntu@<VM_IP>

sudo apt update && sudo apt -y upgrade
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
sudo apt -y install git
newgrp docker
docker --version && docker compose version
```

## 2. Clone both private repos (siblings)

Git asks for a username/password: use your GitHub username and a **Personal
Access Token** (repo read scope) as the password.

```bash
sudo mkdir -p /srv/jengalink
sudo chown -R $USER:$USER /srv/jengalink
git clone https://github.com/makokaobama332-cmyk/buildlink.backend.git   /srv/jengalink/buildlink.backend
git clone https://github.com/makokaobama332-cmyk/buildlink.frontend.git  /srv/jengalink/buildlink.frontend
```

Recreate the build-context filter (the Docker build context is the parent dir):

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

## 3. Host directories and tunnel credentials

On the **Windows PC**, copy the tunnel credentials to the VM:

```powershell
scp "$env:USERPROFILE\.cloudflared\5a6e8ef8-f1b2-4328-9d7e-96042580cce5.json" `
    ubuntu@<VM_IP>:/tmp/creds.json
```

On the **VM**:

```bash
sudo mkdir -p /srv/jengalink/cloudflared-creds /srv/jengalink/data /srv/jengalink/backups
sudo cp /tmp/creds.json /srv/jengalink/cloudflared-creds/5a6e8ef8-f1b2-4328-9d7e-96042580cce5.json
sudo chmod 644 /srv/jengalink/cloudflared-creds/*.json
sudo chown -R 1000:1000 /srv/jengalink/data /srv/jengalink/backups
rm /tmp/creds.json
```

## 4. `.env`

```bash
cd /srv/jengalink/buildlink.backend
cp .env.production.example .env
nano .env
```

Set (leave everything else commented):

```dotenv
PORT=3000
HOST_IP=127.0.0.1
NODE_ENV=production
CLOUDFLARE_DIR=/srv/jengalink/cloudflared-creds
CLOUDFLARE_TUNNEL_ID=5a6e8ef8-f1b2-4328-9d7e-96042580cce5

# First start only — creates the admin, then remove these two lines.
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=<a-strong-password>
```

Never commit `.env` or the credentials JSON.

## 5. Start

```bash
cd /srv/jengalink/buildlink.backend
docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.tunnel.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.tunnel.yml ps
curl http://127.0.0.1:3000/api/health
```

Check the tunnel registered over IPv4 (the host may have no IPv6 route):

```bash
docker logs buildlink-cloudflared --tail 20
# expect: "Registered tunnel connection ... ip=198.41..."
```

## 6. Cut over (stop this PC)

Do this once the VM's stack is healthy. As **Administrator** on Windows:

```powershell
Disable-ScheduledTask -TaskName 'JengaLink'
cd C:\Projects\Buildlinks\buildlink.backend
docker compose -f docker-compose.yml -f docker-compose.tunnel.yml down
```

Both machines must not keep serving the same tunnel.

## 7. Verify publicly

```bash
curl https://getjengalink.co.ke/api/health
# {"status":"ok"}
```

Open <https://getjengalink.co.ke>, sign in as the admin, then remove the
`ADMIN_EMAIL` / `ADMIN_PASSWORD` lines on the VM and restart:

```bash
cd /srv/jengalink/buildlink.backend
nano .env
docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.tunnel.yml up -d
```

## 8. Backups and updates

Backups are written to `/srv/jengalink/backups` (newest 14). Copy them off the
VM regularly (rsync/rclone). To deploy code changes:

```bash
cd /srv/jengalink
git -C buildlink.backend pull
git -C buildlink.frontend pull
cd buildlink.backend
docker compose -f docker-compose.yml -f docker-compose.prod.yml -f docker-compose.tunnel.yml up -d --build
```

Data lives in `/srv/jengalink/data`, so rebuilds do not touch it.
