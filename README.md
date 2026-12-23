# Smart Charging Server

A Node.js service that combines P1 smart-meter readings with Smappee EV
charger controls. It calculates the safest charging percentage available
from surplus solar/grid export and applies that percentage to the charger.

## How it works

1. The server reads `active_power_w` from a P1 monitor.
2. `calculateEVPower` compares the grid balance with the charger's current
   consumption and chooses the closest supported percentage.
3. `EVChargingController` applies the percentage to Smappee.
4. The process repeats at a configurable interval without overlapping
   monitoring cycles.

Positive P1 power means the property is consuming from the grid; negative
power means it is exporting. A reading of zero or a positive value prevents
the charger from starting when it is currently off.

## Requirements

- Node.js 18 or newer
- A P1 monitor exposing JSON at `http://<P1-IP>/api/v1/data`
- Smappee API credentials and a charging station/connector endpoint

## Configuration

Copy the environment template and fill in the Smappee credentials:

```sh
cp .env.example .env
```

```dotenv
CLIENT_ID=
CLIENT_SECRET=
USERNAME=
PASSWORD=
```

The server also reads `PORT` from the environment, defaulting to `8080`.

Edit [config.js](config.js) for the P1 address, monitoring interval, and
Smappee URLs:

- `P1.ip`: P1 monitor IP address
- `processing.interval`: milliseconds between monitoring cycles
- `smappee.auth`: OAuth token endpoint
- `smappee.ctrl`: charging station connector mode endpoint

Never commit `.env`; it is ignored by Git.

## Install and run

```sh
npm install
npm start
```

The server starts listening on `http://localhost:8080` and begins monitoring
after the configured interval.

## HTTP API

The API allows requests from `http://localhost:8100` through CORS.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Health/readiness message |
| `GET` | `/mode` | Current charger mode and smart-charging state |
| `GET` | `/percentage` | Last successfully applied charger percentage |
| `GET` | `/smartcharging` | Current smart-charging state |
| `POST` | `/smartcharging` | Enable or disable smart charging |

The POST endpoint expects JSON:

```json
{"smartcharging": true}
```

When smart charging is disabled, the controller returns the charger to its
default 30% mode. When enabled, the controller resumes applying calculated
percentages.

## Testing

```sh
npm test
```

The suite covers power-selection behavior and controller retry/state behavior.

## Release notes

### 1.0.0

- Added P1 power monitoring and Smappee charging controls.
- Added smart-charging enable/disable API.
- Added charger percentage calculation and Jest tests.