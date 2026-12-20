# syntax=docker/dockerfile:1

# Node 22.14 matches .node-version and provides the built-in node:sqlite module.
FROM node:22.14.0-bookworm-slim

ENV HOST=0.0.0.0 \
    PORT=3000 \
    DATA_DIR=/var/lib/buildlink \
    FRONTEND_DIR=/usr/share/buildlink/frontend

WORKDIR /app

# The app has no npm dependencies. package.json and test/ are kept so
# `npm test` and `npm run dev` work from inside the container too.
COPY buildlink.backend/package.json \
     buildlink.backend/server.js \
     buildlink.backend/start-site.js ./
COPY buildlink.backend/test/ ./test/

# Static location data is read from __dirname/data, independently of DATA_DIR.
COPY buildlink.backend/data/kenya-locations.json \
     buildlink.backend/data/kenya-locations-LICENSE.txt \
     buildlink.backend/data/tanzania-locations.json \
     buildlink.backend/data/tanzania-locations-LICENSE.txt ./data/

COPY buildlink.frontend/ /usr/share/buildlink/frontend/

RUN mkdir -p "$DATA_DIR" && chown -R node:node "$DATA_DIR"

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
