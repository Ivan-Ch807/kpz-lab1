FROM node:22

WORKDIR /app

COPY app/package*.json ./
RUN npm install --omit=dev

COPY app/ ./

EXPOSE 5456

CMD ["node", "index.js"]
