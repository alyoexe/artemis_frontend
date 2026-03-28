# Stage 1: Build Process
FROM node:20-alpine as build-stage

WORKDIR /app

# Dependency installation (Layer caching)
COPY package*.json ./
RUN npm install

# Copy source and build binary
COPY . .
RUN npm run build

# Stage 2: Production Serving via Nginx
FROM nginx:stable-alpine as production-stage

# Copy the build artifacts from the build-stage
COPY --from=build-stage /app/dist /usr/share/nginx/html

# Copy the custom Nginx configuration for React routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
