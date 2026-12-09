const temporaryErrors = new Set(['UPSTREAM_TIMEOUT', 'UPSTREAM_UNAVAILABLE', 'UPSTREAM_INTERRUPTED']);

// Agora emits these codes before it can return the upstream reply. Unknown
// 503 responses still follow the existing identity fail-closed contract.
export function isTemporaryGatewayFailure(response, data) {
  return response.status === 503 && temporaryErrors.has(data?.error);
}
