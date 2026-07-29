import { Activity, Bot, ExternalLink, GitBranch, PanelRight, TerminalSquare } from 'lucide-react'
import { useState } from 'react'
import type { PiAgentProfile, SessionState, SessionStats, ThreadRecord } from '../../shared/contracts'
import { UsageDashboardPopover } from './UsageDashboardPopover'

export type ThreadTab = 'transcript' | 'changes'

interface ThreadHeaderProps {
  thread: ThreadRecord
  piProfile?: PiAgentProfile
  isGit: boolean
  projectId: string
  state: SessionState
  stats?: SessionStats
  tab: ThreadTab
  workspaceOpen: boolean
  terminalOpen: boolean
  onTabChange: (tab: ThreadTab) => void
  onOpenEditor: () => void
  onToggleWorkspace: () => void
  onToggleTerminal: () => void
  onStateChange: (state: SessionState) => void
  onStatsChange: (stats: SessionStats | undefined) => void
}

export function ThreadHeader({
  thread,
  piProfile,
  isGit,
  projectId,
  state,
  stats,
  tab,
  workspaceOpen,
  terminalOpen,
  onTabChange,
  onOpenEditor,
  onToggleWorkspace,
  onToggleTerminal,
  onStateChange,
  onStatsChange,
}: ThreadHeaderProps): React.JSX.Element {
  const [usageOpen, setUsageOpen] = useState(false)

  return (
    <header className="thread-header">
      <div className="thread-titlebar drag-region">
        <div className="thread-heading no-drag">
          <div className="thread-heading-row">
            <h1>{thread.title}</h1>
            {piProfile && (
              <span className="pi-profile-badge" title={`Pi agent: ${piProfile.name}\n${piProfile.path}`}>
                <Bot size={11} /> {piProfile.name}
              </span>
            )}
            {thread.worktree && <span className="worktree-badge"><GitBranch size={11} /> {thread.worktree.branch}</span>}
          </div>
          <div className="thread-cwd" title={thread.cwd}>{thread.cwd}</div>
        </div>
        <div className="thread-actions no-drag">
          <div className="usage-dashboard-wrap">
            <button className={`header-button ${usageOpen ? 'is-active' : ''}`} onClick={() => setUsageOpen((open) => !open)}>
              <Activity size={13} />
              {stats?.contextUsage?.percent == null ? 'Usage' : `${Math.round(stats.contextUsage.percent)}%`}
            </button>
            {usageOpen && (
              <UsageDashboardPopover
                threadId={thread.id}
                projectId={projectId}
                state={state}
                stats={stats}
                onStateChange={onStateChange}
                onStatsChange={onStatsChange}
                onClose={() => setUsageOpen(false)}
              />
            )}
          </div>
          <button className="header-button icon-only" onClick={onOpenEditor} title="Open in editor" aria-label="Open in editor">
            <ExternalLink size={14} />
          </button>
          <button className={`header-button icon-only ${terminalOpen ? 'is-active' : ''}`} onClick={onToggleTerminal} title="Terminal" aria-label="Toggle terminal">
            <TerminalSquare size={14} />
          </button>
          <button className={`header-button icon-only ${workspaceOpen ? 'is-active' : ''}`} onClick={onToggleWorkspace} title="Workspace tools" aria-label="Toggle workspace tools">
            <PanelRight size={14} />
          </button>
        </div>
      </div>
      <div className="thread-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'transcript'} className={tab === 'transcript' ? 'is-active' : ''} onClick={() => onTabChange('transcript')}>
          Transcript
        </button>
        {isGit && (
          <button role="tab" aria-selected={tab === 'changes'} className={tab === 'changes' ? 'is-active' : ''} onClick={() => onTabChange('changes')}>
            Changes
          </button>
        )}
      </div>
    </header>
  )
}
