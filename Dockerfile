# Static single-file + assets app (no Node.js build step required)
FROM nginx:1.27-alpine

# Cloud Run passes PORT (default 8080); nginx:alpine renders /etc/nginx/templates/*.template
ENV PORT=8080

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY VideoStudio3.html /usr/share/nginx/html/VideoStudio3.html
COPY VideoStudio3.html /usr/share/nginx/html/index.html
COPY assets/ /usr/share/nginx/html/assets/

EXPOSE 8080
