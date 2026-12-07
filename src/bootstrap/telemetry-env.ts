/** Whether the environment asks for telemetry: an endpoint to send to, and the SDK not turned off. */
export function telemetryEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim()) && env.OTEL_SDK_DISABLED?.toLowerCase() !== 'true';
}
