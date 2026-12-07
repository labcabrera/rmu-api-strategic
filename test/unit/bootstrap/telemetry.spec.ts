import { logs, SeverityNumber, type Logger, type LogRecord } from '@opentelemetry/api';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { telemetryEnabled } from '../../../src/bootstrap/telemetry-env.js';
import { TelemetryLogger } from '../../../src/bootstrap/telemetry-logger.js';

describe('telemetryEnabled', () => {
  it('is off without an endpoint', () => {
    expect(telemetryEnabled({})).toBe(false);
    expect(telemetryEnabled({ OTEL_EXPORTER_OTLP_ENDPOINT: '  ' })).toBe(false);
  });

  it('is on with an endpoint', () => {
    expect(telemetryEnabled({ OTEL_EXPORTER_OTLP_ENDPOINT: 'http://collector:4318' })).toBe(true);
  });

  it('is off when the SDK is disabled', () => {
    expect(telemetryEnabled({ OTEL_EXPORTER_OTLP_ENDPOINT: 'http://collector:4318', OTEL_SDK_DISABLED: 'TRUE' })).toBe(false);
  });
});

describe('TelemetryLogger', () => {
  let stdout: ReturnType<typeof vi.spyOn>;
  afterEach(() => vi.restoreAllMocks());

  function capture(): LogRecord[] {
    const records: LogRecord[] = [];
    vi.spyOn(logs, 'getLogger').mockReturnValue({ emit: (record: LogRecord) => records.push(record) } as unknown as Logger);
    stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    return records;
  }

  it('emits a record with the level and the component, and still writes to the console', () => {
    const records = capture();
    new TelemetryLogger().log('Race created', 'RacesService');
    expect(records).toEqual([
      { severityNumber: SeverityNumber.INFO, severityText: 'INFO', body: 'Race created', attributes: { 'code.namespace': 'RacesService' } },
    ]);
    expect(stdout).toHaveBeenCalledWith(expect.stringContaining('Race created'));
  });

  it('carries the stack of an error', () => {
    const records = capture();
    new TelemetryLogger().error('Boom', 'Error: Boom\n    at somewhere', 'Bootstrap');
    expect(records[0]).toMatchObject({
      severityNumber: SeverityNumber.ERROR,
      severityText: 'ERROR',
      body: 'Boom',
      attributes: { 'code.namespace': 'Bootstrap', 'exception.stacktrace': 'Error: Boom\n    at somewhere' },
    });
  });

  it('emits objects as JSON and nothing below the enabled level', () => {
    const records = capture();
    const logger = new TelemetryLogger({ logLevels: ['error', 'warn'] });
    logger.debug('hidden');
    logger.warn({ races: 3 });
    expect(records.map(record => record.body)).toEqual(['{"races":3}']);
    expect(records[0].severityText).toBe('WARN');
  });

  it('takes the message of an error and survives a value that is not JSON', () => {
    const records = capture();
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    const logger = new TelemetryLogger();
    logger.log(new Error('Broken'));
    logger.log(circular);
    logger.log(undefined);
    expect(records.map(record => record.body)).toEqual(['Broken', '[object Object]', 'undefined']);
    expect(records[0].attributes).toEqual({});
  });

  it('does nothing more than the console line when no SDK is started', () => {
    vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    expect(() => new TelemetryLogger().log('plain')).not.toThrow();
  });
});
