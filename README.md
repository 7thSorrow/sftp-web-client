# SFTP Web Client

Simple, beautiful web-based SFTP client built with Node.js and Docker.

## Features
- Connect to any SSH/SFTP server
- Browse remote directories
- Download and upload files
- Modern, responsive UI
- Runs in Docker container

## Quick Start

### Using Docker Hub
```bash
docker run -p 3000:3000 7thsorrow/sftp-web-client:1.0
```

### Using Docker Compose
```bash
docker-compose up -d
```

Then open http://localhost:3000 in your browser.

## Usage
1. Enter SSH server details (host, port, username, password)
2. Click Connect
3. Browse files and folders
4. Download or upload files

## Docker Hub
https://hub.docker.com/r/7thsorrow/sftp-web-client

## License
MIT
