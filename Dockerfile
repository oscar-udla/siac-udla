FROM node:20-alpine

WORKDIR /app

# Copiar archivos de dependencias primero (cache de capas Docker)
COPY package*.json ./

RUN npm install

# Copiar el resto del código fuente
COPY . .

# Crear directorio para archivos subidos
RUN mkdir -p uploads

EXPOSE 3000

CMD ["npm", "run", "dev"]
