import type { AgentMessage } from './contracts'

/**
 * Branch is only offered at durable history points: user prompts, and the
 * final assistant message of a response — not intermediate tool-call steps.
 */
export function isBranchableMessage(message: AgentMessage, index: number, rows: AgentMessage[]): boolean {
  if (message.role === 'user') return true
  if (message.role !== 'assistant') return false
  if (message.stopReason === 'toolUse') return false
  if (message.stopReason != null) return true

  // Sessions without stopReason: keep only the last assistant before the next user turn.
  for (let i = index + 1; i < rows.length; i++) {
    const next = rows[i]
    if (next.role === 'user') break
    if (next.role === 'assistant') return false
  }
  return true
}
