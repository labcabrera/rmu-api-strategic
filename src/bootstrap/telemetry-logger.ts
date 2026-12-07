import { ConsoleLogger, type LogLevel } from '@nestjs/common';
import { logs, SeverityNumber } from '@opentelemetry/api';

const SEVERITY: Record<LogLevel, SeverityNumber> = {
  verbose: SeverityNumber.TRACE,
  debug: SeverityNumber.DEBUG,
  log: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
  error: SeverityNumber.ERROR,
  fatal: SeverityNumber.FATAL,
};

/** The text of a logged value, as the console shows it. */
function textOf(message: unknown): string {
  if (typeof message === 'string') return message;
  if (message instanceof Error) return message.message;
  try {
    return JSON.stringify(message) ?? String(message);
  } catch {
    return String(message);
  }
}

/**
 * The Nest console logger, which also emits every line as an OpenTelemetry log record. The record takes the trace
 * and span of the request in progress from the active context, so a log is found from its trace. Without a started
 * SDK the OpenTelemetry API does nothing and only the console line is written.
 */
export class TelemetryLogger extends ConsoleLogger {
  protected override printMessages(
    messages: unknown[],
    context = '',
    logLevel: LogLevel = 'log',
    writeStreamType?: 'stdout' | 'stderr',
    errorStack?: unknown,
    params?: Record<string, any>,
  ): void {
    super.printMessages(messages, context, logLevel, writeStreamType, errorStack, params);
    const otel = logs.getLogger('rmu-api-core');
    for (const message of messages) {
      otel.emit({
        severityNumber: SEVERITY[logLevel],
        severityText: logLevel === 'log' ? 'INFO' : logLevel.toUpperCase(),
        body: textOf(message),
        attributes: {
          ...(context ? { 'code.namespace': context } : {}),
          ...(typeof errorStack === 'string' ? { 'exception.stacktrace': errorStack } : {}),
        },
      });
    }
  }
}
