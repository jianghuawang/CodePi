import { describe, expect, it } from 'vitest'
import { isBranchableMessage } from '../src/shared/branchable-message'
import type { AgentMessage, AssistantContent, AssistantMessage } from '../src/shared/contracts'

function user(timestamp: number): AgentMessage {
  return { role: 'user', content: 'hello', timestamp }
}

function assistant(
  timestamp: number,
  stopReason?: AssistantMessage['stopReason'],
  content: AssistantContent[] = [{ type: 'text', text: 'done' }],
): AgentMessage {
  return {
    role: 'assistant',
    content,
    timestamp,
    ...(stopReason ? { stopReason } : {}),
  }
}

describe('isBranchableMessage', () => {
  it('allows branching from user prompts', () => {
    const rows = [user(1), assistant(2, 'toolUse', [{ type: 'toolCall', id: 't1', name: 'bash', arguments: {} }]), assistant(3, 'stop')]
    expect(isBranchableMessage(rows[0], 0, rows)).toBe(true)
  })

  it('hides branch on intermediate toolUse assistant messages', () => {
    const rows = [
      user(1),
      assistant(2, 'toolUse', [{ type: 'toolCall', id: 't1', name: 'bash', arguments: { command: 'ls' } }]),
      assistant(3, 'toolUse', [{ type: 'toolCall', id: 't2', name: 'read', arguments: { path: 'a.ts' } }]),
      assistant(4, 'stop', [{ type: 'text', text: 'All set.' }]),
    ]
    expect(isBranchableMessage(rows[1], 1, rows)).toBe(false)
    expect(isBranchableMessage(rows[2], 2, rows)).toBe(false)
    expect(isBranchableMessage(rows[3], 3, rows)).toBe(true)
  })

  it('allows branching from error/aborted terminal assistant messages', () => {
    const rows = [user(1), assistant(2, 'error', [{ type: 'text', text: 'failed' }])]
    expect(isBranchableMessage(rows[1], 1, rows)).toBe(true)
  })

  it('falls back to the last assistant before the next user when stopReason is missing', () => {
    const rows = [
      user(1),
      assistant(2, undefined, [{ type: 'toolCall', id: 't1', name: 'bash', arguments: {} }]),
      assistant(3, undefined, [{ type: 'text', text: 'done' }]),
      user(4),
      assistant(5, undefined, [{ type: 'text', text: 'next' }]),
    ]
    expect(isBranchableMessage(rows[1], 1, rows)).toBe(false)
    expect(isBranchableMessage(rows[2], 2, rows)).toBe(true)
    expect(isBranchableMessage(rows[4], 4, rows)).toBe(true)
  })
})
