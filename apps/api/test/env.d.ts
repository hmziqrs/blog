type BaseBindings = import("../src/env").Bindings;
type TestEnv = BaseBindings & {
  TEST_MIGRATIONS: import("cloudflare:test").D1Migration[];
};

declare module "cloudflare:workers" {
  interface ProvidedEnv extends BaseBindings {
    TEST_MIGRATIONS: import("cloudflare:test").D1Migration[];
  }
}

declare module "cloudflare:test" {
  export const env: TestEnv;
  export function createExecutionContext(): ExecutionContext;
  export function createMessageBatch<T>(
    queueName: string,
    messages: T[],
  ): import("@cloudflare/workers-types").MessageBatch<T>;
  export function getQueueResult<T>(
    batch: import("@cloudflare/workers-types").MessageBatch<T>,
    ctx: ExecutionContext,
  ): Promise<{
    explicitAcks: string[];
    retryMessages: { msgId: string }[];
    ackAll: boolean;
    retryBatch: { retry: boolean };
  }>;
  export function waitOnExecutionContext(ctx: ExecutionContext): Promise<void>;
  export function applyD1Migrations(db: D1Database, migrations: D1Migration[]): Promise<void>;
  export type D1Migration = { name: string; content: string };

  interface ProvidedEnv extends BaseBindings {
    TEST_MIGRATIONS: D1Migration[];
  }
}
