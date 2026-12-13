FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV TASKS_FILE=/data/tasks.json
ENTRYPOINT ["node", "dist/index.js"]
