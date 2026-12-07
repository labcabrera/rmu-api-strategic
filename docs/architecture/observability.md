# Observability

This document describes the logs, metrics, traces and health checks of rmu-api-strategic. It is intended for developers and for whoever operates the service.

## Telemetry

The service sends traces, metrics and logs with OpenTelemetry, pushed over OTLP (`http/protobuf`) to a collector. It is off by default: it starts only when `OTEL_EXPORTER_OTLP_ENDPOINT` is set, and without it nothing of OpenTelemetry is loaded.

`src/telemetry.ts` starts the SDK before the application. Node loads it first (`node --import ./dist/telemetry.js dist/main.js`), which is how the image and `pnpm start:prod` run. `pnpm start:dev` runs without telemetry.

The service sends to a collector and never to the final backend, so it holds no credentials of it. On the platform the collector is the Grafana Alloy agent, which forwards to Grafana Cloud, or the local `grafana/otel-lgtm` container.

| Variable | Description | Default |
| --- | --- | --- |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Base address of the collector, for example `http://rmu-alloy:4318`. Empty turns telemetry off. | - |
| `OTEL_SERVICE_NAME` | Name of the service in the three signals. | `rmu-api-strategic` |
| `OTEL_RESOURCE_ATTRIBUTES` | Other attributes of the service, for example `deployment.environment.name=production`. | - |
| `OTEL_TRACES_SAMPLER`, `OTEL_TRACES_SAMPLER_ARG` | Sampling of traces, for example `parentbased_traceidratio` and `0.2`. | Every trace |
| `OTEL_TRACES_EXPORTER`, `OTEL_METRICS_EXPORTER`, `OTEL_LOGS_EXPORTER` | `none` turns one signal off. | `otlp` |
| `OTEL_SDK_DISABLED` | `true` turns telemetry off without removing the endpoint. | `false` |
| `OTEL_LOG_LEVEL` | Diagnostic level of the SDK itself, written to standard output. | `info` |

These are the standard names of OpenTelemetry, read by the SDK, and the only variables of the service without the `RMU_` prefix. The SDK reads the rest of the standard `OTEL_*` variables as well.

The version of the service (`service.version`) comes from `package.json`. If the collector does not answer, the SDK drops what does not fit in its queue: requests are not delayed and the service does not fail.

With telemetry on, the container uses about 45 MB more of memory (about 145 MB after startup and 305 MB at its startup peak, against 100 MB and 265 MB without it).

## Logging

The Nest logger writes plain text lines to standard output, with the time, the level, the component and the message. `LOG_LEVEL` sets the lowest level written (`error`, `warn`, `info`, `debug` or `verbose`).

With telemetry on, every line is also sent as an OpenTelemetry log record (`src/bootstrap/telemetry-logger.ts`) with its severity, the component in `code.namespace`, the stack of an error in `exception.stacktrace`, and the trace and span of the request in progress. That is the correlation identifier: the logs of a request are found from its trace. The text of standard output does not carry it.

## Metrics

The service exposes no metrics endpoint. With telemetry on it pushes:

- duration and count of the HTTP requests it serves, by route, method and status code (`http.server.request.duration`);
- duration of the HTTP requests it makes (`http.client.request.duration`);
- MongoDB connections in use (`db.client.connection.count`) and duration of the Kafka operations (`messaging.client.operation.duration`);
- the Node.js runtime: event loop delay and utilization, heap by space and garbage collection time.

There are no metrics of the domain.

## Tracing

With telemetry on, each request is a trace with spans of the HTTP server, the Express middleware and route, the Mongoose and MongoDB operations, the Kafka messages produced and consumed, and the outgoing HTTP calls. The context travels in the W3C `traceparent` header, also in the Kafka messages, so a trace continues in the services that are instrumented.

Requests to `/v1/health` are not traced. Spans carry no request headers or bodies. NestJS has no spans of its own: its instrumentation does not support the version of Nest in use, and the route comes from Express.

## Health checks

`GET /v1/health` is public and is never rate limited. It pings MongoDB and checks that the heap and the resident memory of the process stay under 350 MB each, and answers `503` when a check fails. The image uses it as its `HEALTHCHECK`. There are no separate liveness and readiness endpoints.

`GET /v1/info` needs a token and returns the name, the version and the uptime of the service.

Both are operational endpoints for the platform. They are not part of the OpenAPI contract.

## Dashboards and alerts

Not applicable. No dashboards or alerts are defined for the service.
