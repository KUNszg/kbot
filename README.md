<div align="center">

<img src="kbot-website/public/kbot-logo.png" alt="KsyncBot logo" width="128" height="128">

# KsyncBot

**A Twitch chatbot for Spotify control, username history and third-party emote tracking, with its own web dashboard.**

[![Version](https://img.shields.io/github/package-json/v/KUNszg/kbot?color=9146FF)](package.json)
[![License: GPL v3](https://img.shields.io/badge/license-GPLv3-blue.svg)](LICENSE.md)
[![Last commit](https://img.shields.io/github/last-commit/KUNszg/kbot)](https://github.com/KUNszg/kbot/commits/master)
[![Issues](https://img.shields.io/github/issues/KUNszg/kbot)](https://github.com/KUNszg/kbot/issues)
[![Stars](https://img.shields.io/github/stars/KUNszg/kbot?style=flat)](https://github.com/KUNszg/kbot/stargazers)

[Website](https://kunszg.com) ·
[Commands](https://kunszg.com/commands) ·
[Emote checker](https://kunszg.com/emotechecker) ·
[Report a bug](https://github.com/KUNszg/kbot/issues/new)

</div>

---

## Table of contents

- [About](#about)
- [Features](#features)
- [Commands](#commands)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [HTTP API](#http-api)
- [Development](#development)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

## About

KsyncBot (`kbot`) lives in Twitch chat and answers to the `kb` prefix. This repository holds the
whole platform: the bot, its background workers, a REST API, the [kunszg.com](https://kunszg.com)
website and the Kubernetes manifests that run it all.

```text
viewer:    kb music
KsyncBot:  viewer, current song playing on your Spotify: Never Gonna Give You Up by Rick Astley, ▶  [01:12/03:33]
```

To use the hosted bot, log in with Twitch at [kunszg.com](https://kunszg.com) and connect Spotify
on your account page. You only need the rest of this document to run or work on the code.

## Features

- **Spotify in chat**: show what you or another user is playing, and play or queue tracks.
- **Username history**: look up the previous names of a Twitch account.
- **Emote tracking**: records 7TV, BetterTTV and FrankerFaceZ emotes added to and removed from
  tracked channels.
- **Chat safety**: responses are checked for mass pings, blocked terms and each channel's own
  banphrase API before they are sent.
- **Privacy controls**: per-command opt-outs and a Spotify lookup permission.
- **Web dashboard**: Twitch login, connected apps, command list, emote checker, live statistics and
  service status.
- **Independent services**: workers communicate through RabbitMQ and report heartbeats to Redis.

## Commands

| Command                      | Aliases                                | Description                                     |
| ---------------------------- | -------------------------------------- | ----------------------------------------------- |
| `kb music [@user]`           | `spotify`                              | Show the track you or another user is playing   |
| `kb music play <song>`       |                                        | Play a track on your Spotify ¹                  |
| `kb music queue <song>`      |                                        | Add a track to your Spotify queue ¹             |
| `kb music allow \| disallow` |                                        | Allow or block others from looking up your song |
| `kb namechange [user]`       | `nc`, `name`, `names`, `username(s)`   | Show an account's recorded username changes     |
| `kb ping`                    | `peng`, `pong`, `pang`, `pung`, `pyng` | Show uptime and processing latency              |
| `kb commands`                |                                        | Link to the command list                        |
| `kb website`                 |                                        | Link to the project website                     |
| `kb register`                |                                        | Explain how to connect your apps                |
| `kb unregister`              |                                        | Explain how to remove connected apps            |

¹ Requires Spotify Premium and an active Spotify device.

Aliases are stored in the database, so the [live command list](https://kunszg.com/commands) is the
up-to-date reference. Commands under `lib/commands_old` are legacy code and are not loaded.

## Architecture

```mermaid
flowchart LR
    Twitch([Twitch chat])
    Emotes([7TV / BTTV / FFZ])
    Spotify([Spotify API])
    Browser([Browser])

    Bot[Bot backend]
    Filler[Queue filler]
    Logger[Message logger]
    Jobs[Job manager]
    Updater[Emote updater]
    API[REST API]
    Web[Next.js website]

    MQ[[RabbitMQ]]
    DB[(MySQL)]
    Cache[(Redis)]

    Twitch <--> Bot
    Bot --> Spotify
    Bot <--> DB & Cache

    Twitch --> Filler --> MQ
    MQ --> Logger --> DB

    Jobs <--> DB & Cache
    Jobs --> MQ
    MQ --> Updater --> DB
    Emotes --> Updater

    Browser --> Web
    Web <--> DB & Cache
    Web --> Spotify
    API <--> DB & Cache
```

### Services

| Service     | Entry point                      | Responsibility                                                     |
| ----------- | -------------------------------- | ------------------------------------------------------------------ |
| Bot backend | `lib/commandManager.js`          | Reads chat, runs commands and sends responses                      |
| Job manager | `lib/job-manager/taskManager.js` | Runs recurring tasks listed in the `global_tasks` table            |
| Mirrors     | `lib/mirrors/mirrors.js`         | Runs one queue worker, selected with [`APP_NAME`](#mirror-workers) |
| REST API    | `api/api.js`                     | Serves public endpoints and receives GitHub webhooks               |
| Website     | `kbot-website/`                  | Next.js dashboard and its own API routes                           |

All Node.js services share `commons/`, which manages connections to MySQL, Redis, RabbitMQ, Twitch,
Discord and WebSockets, and provides the data repositories.

### How a command is handled

1. The message is normalized and its alias resolved.
2. The bot checks the prefix, command name, user cooldown and ban list.
3. The command runs, and its execution is logged to MySQL.
4. The response passes the blocked-term, mass-ping and banphrase checks.
5. The bot sends the response to chat.

### Project structure

```text
kbot/
├── api/             REST API, legacy pages and GitHub webhook handler
├── commons/         Shared service connectors and repositories
├── consts/          Bot responses, regular expressions and service settings
├── data/            Static data files
├── k8s/             Kubernetes manifests, cron jobs and cluster helpers
├── kbot-website/    Next.js website (separate npm package)
└── lib/
    ├── commands/    Active chat commands
    ├── credentials/ Configuration template
    ├── job-manager/ Scheduler and recurring tasks
    ├── mirrors/     Queue workers for chat logs and emotes
    └── utils/       Message processing helpers
```

### Tech stack

| Area           | Technologies                                      |
| -------------- | ------------------------------------------------- |
| Backend        | Node.js, Express, dank-twitch-irc                 |
| Website        | Next.js, React, TypeScript, Tailwind CSS, Auth.js |
| Data           | MySQL, Redis, RabbitMQ                            |
| Infrastructure | Docker, Kubernetes (Minikube), GitHub Actions     |
| Observability  | Grafana, Loki, Promtail                           |

## Getting started

> [!IMPORTANT]
> The repository does not include a database schema or seed data. To run the services you need an
> existing MySQL database with the tables they query.

### Prerequisites

- Node.js 22.13 or newer in the 22.x line, or Node.js 24
- MySQL, Redis and RabbitMQ
- A Twitch account with a chat OAuth token
- Twitch and Spotify developer applications, for website login and music features

### Installation

```bash
git clone https://github.com/KUNszg/kbot.git
cd kbot
npm ci
cp lib/credentials/config_template.js lib/credentials/config.js
```

Fill in `lib/credentials/config.js` as described in [Configuration](#configuration). The file is
ignored by Git.

The bot's identity is hardcoded. To run it under your own account, change the username in
`commons/connector/consts/serviceConfigs.js` and `commons/repositories/CommonRepository.js`, and
the bot's user ID and development channel in `commons/connector/services/tmiClient.js`.

### Run the services

Run each service from the repository root in its own terminal:

```bash
node lib/commandManager.js                         # Bot
node lib/job-manager/taskManager.js                # Job manager
APP_NAME=UPDATE_EMOTES_LIST node lib/mirrors/mirrors.js  # One mirror worker
```

The API loads its routes relative to its own folder and listens on port 8080:

```bash
node api/api.js
```

> [!TIP]
> Set `MODE=development` to make the bot join only its development channel. Without it, the bot
> joins every channel in the database on Linux and macOS, or a few hardcoded channels on Windows.

In PowerShell, set variables first: `$env:MODE = 'development'; node lib/commandManager.js`.

### Run the website

The website uses the shared connectors, so complete the root installation first. Then create
`kbot-website/.env.local` with the [website variables](#website) and run:

```bash
cd kbot-website
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The job manager and some mirror workers also
use ports 3000 and 3001. If you run them together, start the website with `npm run dev -- -p 3100`
and update `NEXTAUTH_URL` to match.

## Configuration

Backend settings come from `lib/credentials/config.js`. Where the table lists an environment
variable, it takes precedence over the file.

### Backend

| Config key                                                                        | Environment variable | Purpose                                     |
| --------------------------------------------------------------------------------- | -------------------- | ------------------------------------------- |
| `oauth`                                                                           | `oauth`              | Twitch chat token (`oauth:...`)             |
| `client_id`, `client_secret`                                                      | –                    | Twitch application, for token renewal       |
| `client_id_spotify`, `client_secret_spotify`                                      | –                    | Spotify application                         |
| `db_host`, `db_server_user`, `db_pass`, `db_name`                                 | Same names           | MySQL connection                            |
| `redisHost`, `redisPort`                                                          | Same names           | Redis connection                            |
| `rabbitHostname`, `rabbitPort`, `rabbitUsername`, `rabbitPassword`, `rabbitVhost` | Same names           | RabbitMQ connection                         |
| `githubAppAccessToken`                                                            | Same name            | GitHub API access for statistics            |
| `webhook_github_secret`                                                           | –                    | Verifies GitHub webhook signatures          |
| `lastfmApiKey`                                                                    | –                    | Last.fm account linking (legacy page)       |
| `discord`                                                                         | `discord`            | Discord token (not used by the current bot) |

These settings are available only as environment variables:

| Variable                              | Default      | Purpose                                         |
| ------------------------------------- | ------------ | ----------------------------------------------- |
| `PREFIX`                              | `kb`         | Chat command prefix, in lowercase               |
| `MODE`                                | `production` | `development` limits the bot to its own channel |
| `USER_GLOBAL_COOLDOWN_EXPIRATION_SEC` | `5`          | Per-user cooldown between commands, in seconds  |
| `db_port`                             | `3306`       | MySQL port                                      |
| `db_connection_limit`                 | `10`         | Maximum MySQL connections per pool              |
| `db_max_idle`                         | `10`         | Maximum idle MySQL connections                  |
| `APP_NAME`                            | –            | Mirror worker to start                          |

### Mirror workers

| `APP_NAME`                              | Purpose                                                                             |
| --------------------------------------- | ----------------------------------------------------------------------------------- |
| `TWITCH_CHAT_QUEUE_FILLER`              | Sends chat messages to RabbitMQ                                                     |
| `TWITCH_CHAT_MESSAGE_LOGGER`            | Saves queued chat messages to MySQL                                                 |
| `TWITCH_CHAT_BANPHRASED_MESSAGE_LOGGER` | Records messages that contain blocked terms                                         |
| `TWITCH_CHAT_NOTICE_LOGGER`             | Saves queued Twitch notices to MySQL (the queue filler does not currently send any) |
| `UPDATE_EMOTES_LIST`                    | Syncs channel emotes from 7TV, BTTV and FFZ                                         |

### Website

```dotenv
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=replace-with-a-long-random-string
TWITCH_CLIENT_ID=
TWITCH_CLIENT_SECRET=
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
GA_ID=
```

`GA_ID` is the Google Analytics ID. Register these redirect URLs with each provider, replacing the
origin in production:

- **Twitch:** `http://localhost:3000/api/auth/callback/twitch`
- **Spotify:** `<NEXTAUTH_URL>/api/spotify/connect`. Spotify does not accept `localhost`, so use
  `http://127.0.0.1:3000` or an HTTPS origin when testing this connection.

## HTTP API

### Website API

Public, read-only endpoints on `https://kunszg.com`:

| Endpoint                           | Description                        |
| ---------------------------------- | ---------------------------------- |
| `GET /api/stats`                   | Usage, uptime and message rate     |
| `GET /api/modules`                 | Online status of each service      |
| `GET /api/commands`                | Active commands, aliases and usage |
| `GET /api/channels`                | Channels with emote tracking       |
| `GET /api/emotes?search=<channel>` | Emote history for a channel        |

`/api/emotes` also accepts `view` (`added` or `removed`), `type` (`7tv`, `bttv` or `ffz`), `page`
and `limit`.

```bash
curl "https://kunszg.com/api/emotes?search=forsen&type=bttv&limit=10"
```

### Bot API

Served by `api/api.js` on port 8080. Routes under `/api/` are limited to 100 requests per minute
per client.

| Endpoint                                        | Description                             |
| ----------------------------------------------- | --------------------------------------- |
| `GET /healthcheck`                              | Returns `OK` when the server is up      |
| `GET /api/channels`                             | Channels the bot has joined             |
| `GET /api/channels?details=true&channel=<name>` | Details for one channel                 |
| `GET /api/stats`                                | Bot and repository statistics           |
| `GET /api/user?username=<name>`                 | Username history; also accepts `userid` |
| `GET /randomemote`                              | Three random emotes                     |
| `POST /webhooks/github`                         | Signed GitHub webhook receiver          |

## Development

### Add a command

Create `lib/commands/<name>/<name>.js`. The folder and file names must match, and the bot picks the
command up on its next start.

```js
const hello = async (context, { kb, Commons }) => {
  const username = context.userstate['display-name'];

  return {
    response: `hello from ${context.channelName}, ${username}!`,
    mentionExecutorInResponse: false // default: true, prefixes the user's name
  };
};

module.exports.invocation = hello;
```

- `context` holds the channel, user, original message and parsed input
  (`context.standarizedMessageParts.userInput`).
- `kb` holds the connected clients: `sqlClient`, `redisClient`, `rabbitClient` and `tmiClient`.
- Keep response text in `consts/responses.js`.
- Add a row to the `commands` table to list the command on the website and give it aliases.

### Add a scheduled task

Export a function from `lib/job-manager/tasks/<taskName>.js`, then add an active row with the same
task name to `global_tasks`. The job manager checks for newly activated tasks every minute, but must
be restarted to load a new file. A task stops after 10 consecutive failures.

### Tests and code style

```bash
npm test                                  # API integration tests
npx prettier --check "lib/**/*.js"        # Formatting
cd kbot-website && npm run lint           # Website linting
```

The integration tests need a configured `config.js` and live backing services. They are currently
written for Windows and open their database tunnel with PuTTY (`puttyExecutable` in `config.js`).

## Deployment

Production runs on Kubernetes. Each service has its manifests in `k8s/deployments/<service>`, and
most also include a `docker-deploy.sh` script that builds and pushes the image.

| Path                                     | Contents                       |
| ---------------------------------------- | ------------------------------ |
| `k8s/deployments/kbot-*`                 | Application services           |
| `k8s/deployments/{mysql,redis,rabbitmq}` | Data stores and message broker |
| `k8s/deployments/glp-*`                  | Grafana, Loki and Promtail     |
| `k8s/cron-jobs/mysql-backup`             | Daily database backup          |
| `k8s/helpers`                            | Base image and Minikube setup  |

Maintainers deploy with the manually triggered
[Build & Deploy](.github/workflows/deploy.yml) workflow. It builds the selected image, pushes it,
applies the manifest and waits for the rollout.

To deploy your own copy:

1. Replace `docker-registry.app.kunszg.com` with your registry in the Dockerfiles, scripts and
   manifests.
2. Build and push the base image from `k8s/helpers/base-dockerfile` before the services that use it.
3. Create the `kbot-config` ConfigMap and the image pull secret referenced by the manifests.
4. Review volume paths and resource settings, which are specific to the production host.

> [!WARNING]
> Images include `lib/credentials/config.js`. Push them only to a private registry.

## Contributing

Bug reports, ideas and pull requests are welcome. For larger changes, please
[open an issue](https://github.com/KUNszg/kbot/issues) first.

1. Fork the repository and create a branch from `master`.
2. Make your change and format it with the repository's Prettier configuration.
3. Test the services you changed, and never commit credentials.
4. Open a pull request that explains what changed and why.

## Security

Please do not report vulnerabilities in public issues. Contact the maintainer privately through
[their GitHub profile](https://github.com/KUNszg) instead.

## License

KsyncBot is licensed under the [GNU General Public License v3.0](LICENSE.md).

KsyncBot is an independent project and is not affiliated with Twitch, Spotify, 7TV, BetterTTV or
FrankerFaceZ.
