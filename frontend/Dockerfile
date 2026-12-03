FROM node:24-alpine AS dev

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 4300
# --poll: los volumenes de Windows no emiten eventos de archivo.
CMD ["npx", "ng", "serve", "--host", "0.0.0.0", "--port", "4300", "--poll", "2000"]

FROM dev AS build
RUN npx ng build

FROM nginxinc/nginx-unprivileged:alpine AS prod
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/geriatria-ms/browser /usr/share/nginx/html
EXPOSE 8080
