# Omni demo. One image: install, build, start. Listens on $PORT (default 3000).
FROM node:22-alpine
WORKDIR /srv/omni
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build
# Accounts, videos and uploads live here. Mount a persistent volume at /srv/omni/.data
VOLUME ["/srv/omni/.data"]
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
CMD ["npm", "start"]
