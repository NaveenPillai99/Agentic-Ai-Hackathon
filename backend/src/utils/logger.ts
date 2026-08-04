export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export interface LogPayload {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: Record<string, unknown>;
  error?: string;
}

class Logger {
  private formatLog(level: LogLevel, message: string, context?: Record<string, unknown>, err?: unknown): LogPayload {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
      error: err instanceof Error ? err.message : err ? String(err) : undefined,
    };
  }

  info(message: string, context?: Record<string, unknown>) {
    console.log(JSON.stringify(this.formatLog('info', message, context)));
  }

  warn(message: string, context?: Record<string, unknown>) {
    console.warn(JSON.stringify(this.formatLog('warn', message, context)));
  }

  error(message: string, err?: unknown, context?: Record<string, unknown>) {
    console.error(JSON.stringify(this.formatLog('error', message, context, err)));
  }

  debug(message: string, context?: Record<string, unknown>) {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(JSON.stringify(this.formatLog('debug', message, context)));
    }
  }
}

export const logger = new Logger();
