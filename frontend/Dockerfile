# Frontend: Next.js on Node.
FROM node:22-slim

WORKDIR /code

# Install dependencies first so Docker can cache this layer between code changes.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 3000

# Dev server: it reads the NEXT_PUBLIC_* settings when it starts,
# so no secrets or URLs are baked into the image.
CMD ["npm", "run", "dev"]
