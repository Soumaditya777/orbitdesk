import type { IntegrationStatus, IntegrationType } from './types'

export const ERROR_HELP: Record<
  string,
  { title: string; summary: string; causes: string[]; steps: string[] }
> = {
  RATE_LIMITED: {
    title: 'Rate limit exceeded (HTTP 429)',
    summary:
      'The connector sent more requests than the upstream credential allows in the current window. The event was not processed.',
    causes: [
      'A backfill or retry loop is running alongside the regular sync.',
      'Multiple outlets share the same API credential.',
      'Retry-After was ignored by the client integration.',
    ],
    steps: [
      'Check X-RateLimit-Remaining and Retry-After on the failed response.',
      'Throttle the sync to 8 requests/second per outlet and add jittered backoff.',
      'Retry the event once traffic normalises. Successful retries are idempotent.',
      'If failures persist, review the API usage window with the client engineering team.',
    ],
  },
  SCHEMA_VALIDATION: {
    title: 'Payload failed schema validation (HTTP 422)',
    summary:
      'The request reached the API but one or more fields did not match the expected contract. Retrying without a payload change will fail again.',
    causes: [
      'Phone number is not in E.164 format.',
      'A required field such as customer_id or occurred_at is missing.',
      'A custom attribute changed type after a POS configuration update.',
    ],
    steps: [
      'Open the request body and compare it against the endpoint schema.',
      'Fix the offending field at the source or in the transform layer.',
      'Retry the event after deploying the mapping fix.',
      'Add a validation guard in the connector to stop malformed batches earlier.',
    ],
  },
  UPSTREAM_UNAVAILABLE: {
    title: 'Upstream service unavailable (HTTP 500)',
    summary:
      'The downstream POS or commerce service returned a server error after retries. Data for this batch has not been written.',
    causes: [
      'The POS gateway is degraded or restarting.',
      'A large batch timed out at the upstream database.',
      'Network allowlisting changed for the connector egress IP.',
    ],
    steps: [
      'Confirm the upstream status with the client operations team.',
      'Retry the event from the log once the upstream is healthy.',
      'For large batches, split the payload and stagger the replay.',
      'Escalate with the request_id if the error repeats for more than 15 minutes.',
    ],
  },
  INVALID_SIGNATURE: {
    title: 'Webhook signature verification failed (HTTP 401)',
    summary:
      'The HMAC signature did not match the raw request body. The receiving service rejected the event before processing it.',
    causes: [
      'The JSON body was parsed and re-serialised before verification.',
      'The signing secret was rotated in ORBITDESK but not at the receiver.',
      'A proxy modified or decompressed the request body.',
    ],
    steps: [
      'Verify the signature against the raw bytes, not the parsed object.',
      'Confirm the signing secret matches on both sides.',
      'Check for proxies that rewrite or decompress the payload.',
      'Retry after the receiver is redeployed. The event remains replayable.',
    ],
  },
  TIMEOUT: {
    title: 'Connector timed out',
    summary: 'The request exceeded the configured timeout window. The upstream may have processed it, so verify idempotency before replaying.',
    causes: ['Warehouse query exceeded 30 seconds.', 'Network latency between regions.', 'A lock is blocking the cohort write.'],
    steps: [
      'Check whether the upstream recorded the event using its request_id.',
      'Retry only if the event is idempotent or not present upstream.',
      'Review warehouse query performance and increase the timeout if appropriate.',
    ],
  },
}

export function getErrorHelp(code?: string) {
  if (!code) return null
  return ERROR_HELP[code] ?? {
    title: code.replaceAll('_', ' '),
    summary: 'The connector returned an unexpected error. Review the raw response and retry once the cause is understood.',
    causes: ['Unclassified upstream or payload error.'],
    steps: ['Inspect the response body.', 'Confirm credentials and schema.', 'Retry the event and monitor the next sync window.'],
  }
}

export const INTEGRATION_TYPE_META: Record<
  IntegrationType,
  { label: string; description: string }
> = {
  'REST API': { label: 'REST API', description: 'Real-time reads and event ingestion' },
  Webhook: { label: 'Webhook', description: 'Signed lifecycle event delivery' },
  POS: { label: 'POS', description: 'Store transaction sync' },
  'Customer Database': { label: 'Customer Database', description: 'Warehouse and cohort sync' },
}

export function integrationStatusLabel(status: IntegrationStatus) {
  if (status === 'connected') return 'Connected'
  if (status === 'warning') return 'Warning'
  return 'Failed'
}

export function logTone(statusCode: number, resolved: boolean) {
  if (resolved && statusCode < 300) return 'success' as const
  if (statusCode >= 500 || statusCode === 401) return 'danger' as const
  if (statusCode >= 400) return 'warning' as const
  return 'success' as const
}
