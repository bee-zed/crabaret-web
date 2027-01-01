# Crabaret web app

The web app of Crabaret, a media server for computers, containers and Android phones.

This is a changed version of [Jellyfin Web](https://github.com/jellyfin/jellyfin-web), made by the Jellyfin contributors (see `CONTRIBUTORS.md`) and licensed under the GNU GPL version 2. Crabaret is a separate project, not made or endorsed by the Jellyfin team. The names of packages, files and addresses that apps made for Jellyfin rely on are unchanged.

## Build Process

### Dependencies

- [Node.js](https://nodejs.org/en/download)
- npm (included in Node.js)

### Getting Started

1. Clone or download this repository.

   ```sh
   git clone https://github.com/jellyfin/jellyfin-web.git
   cd jellyfin-web
   ```

2. Install build dependencies in the project directory.

   ```sh
   npm install
   ```

3. Run the web client with webpack for local development.

   ```sh
   npm start
   ```

4. Build the client with sourcemaps available.

   ```sh
   npm run build:development
   ```

Review the [Contributing Guide](./CONTRIBUTING.md) for more information on our process and tech stack.
