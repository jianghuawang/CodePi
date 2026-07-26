import { AlertTriangle, Bell, Info, Puzzle, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type {
  ExtensionUiNotifyType,
  ExtensionUiRequest,
  ExtensionUiResponse,
  ExtensionUiWidgetPlacement
} from '../../shared/contracts'

export interface ExtensionWidget {
  lines: string[]
  placement: ExtensionUiWidgetPlacement
}

/** Per-thread UI state driven by Pi extension requests. */
export interface ExtensionUiState {
  pending: ExtensionUiRequest[]
  statuses: Record<string, string>
  widgets: Record<string, ExtensionWidget>
  editorText?: { text: string; nonce: number }
}

export const emptyExtensionUiState: ExtensionUiState = { pending: [], statuses: {}, widgets: {} }

/**
 * Input prompts that announce themselves as skippable (pi-ask-user's
 * "Optional comment (press Enter to skip)..." after a selection, and similar)
 * are answered with an empty value automatically: picking an option should
 * finish the interaction instead of chaining into another prompt.
 */
export function shouldAutoSkipExtensionInput(request: ExtensionUiRequest): boolean {
  if (request.method !== 'input') return false
  const placeholder = request.placeholder ?? ''
  return /\boptional\b/i.test(placeholder) && /\b(?:skip|enter)\b/i.test(placeholder)
}

export interface ExtensionNotice {
  key: number
  threadTitle?: string
  message: string
  notifyType: ExtensionUiNotifyType
}

interface ExtensionUiRequestCardProps {
  request: ExtensionUiRequest
  onRespond: (response: ExtensionUiResponse) => void
}

/**
 * Inline question card rendered at the end of the transcript while a Pi
 * extension waits for input (select / confirm / input / editor).
 */
export function ExtensionUiRequestCard({ request, onRespond }: ExtensionUiRequestCardProps): React.JSX.Element {
  const [value, setValue] = useState(request.method === 'editor' ? request.prefill ?? '' : '')
  const [highlighted, setHighlighted] = useState(0)
  const cardRef = useRef<HTMLElement>(null)
  const fieldRef = useRef<HTMLInputElement>(null)
  const editorRef = useRef<HTMLTextAreaElement>(null)
  const options = request.options ?? []

  useEffect(() => {
    if (fieldRef.current) fieldRef.current.focus()
    else if (editorRef.current) editorRef.current.focus()
    else cardRef.current?.focus()
  }, [])

  // Pi resolves the default itself once `timeout` elapses; dismiss and send a
  // cancel so the shell's pending-request bookkeeping stays clean.
  useEffect(() => {
    if (!request.timeout || request.timeout <= 0) return
    const timer = window.setTimeout(() => onRespond({ cancelled: true }), request.timeout)
    return () => window.clearTimeout(timer)
  }, [request.timeout, onRespond])

  const submit = () => {
    if (request.method === 'select') {
      const selected = options[highlighted]
      if (selected !== undefined) onRespond({ value: selected })
      return
    }
    if (request.method === 'confirm') {
      onRespond({ confirmed: true })
      return
    }
    onRespond({ value })
  }

  return (
    <article className="message message-assistant extension-request-row">
      <div className="message-label">Extension</div>
      <section
        ref={cardRef}
        className="extension-request-card"
        tabIndex={-1}
        aria-label={request.title ?? 'Extension request'}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            onRespond({ cancelled: true })
            return
          }
          if (request.method === 'select') {
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              setHighlighted((current) => Math.min(current + 1, options.length - 1))
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault()
              setHighlighted((current) => Math.max(current - 1, 0))
            }
          }
          if (event.key === 'Enter' && !(request.method === 'editor' && !event.metaKey)) {
            event.preventDefault()
            event.stopPropagation()
            submit()
          }
        }}
      >
        <header className="extension-request-header">
          <Puzzle size={13} />
          <h3>{request.title?.trim() || 'A Pi extension needs input'}</h3>
          <button className="extension-request-close" onClick={() => onRespond({ cancelled: true })} aria-label="Cancel request">
            <X size={12} />
          </button>
        </header>
        {request.message && <p className="extension-request-message">{request.message}</p>}
        {request.method === 'select' && (
          <div className="extension-request-options" role="listbox" aria-label="Options">
            {options.map((option, index) => (
              <button
                key={`${index}-${option}`}
                role="option"
                aria-selected={index === highlighted}
                className={index === highlighted ? 'is-highlighted' : ''}
                onMouseEnter={() => setHighlighted(index)}
                onClick={() => onRespond({ value: option })}
              >
                {option}
              </button>
            ))}
            {options.length === 0 && <span className="extension-request-empty">This request has no options.</span>}
          </div>
        )}
        {request.method === 'input' && (
          <input
            ref={fieldRef}
            className="extension-request-input"
            value={value}
            placeholder={request.placeholder ?? ''}
            onChange={(event) => setValue(event.target.value)}
          />
        )}
        {request.method === 'editor' && (
          <textarea
            ref={editorRef}
            className="extension-request-editor"
            value={value}
            rows={8}
            spellCheck={false}
            onChange={(event) => setValue(event.target.value)}
          />
        )}
        <footer className="extension-request-footer">
          <span className="extension-request-hint">
            {request.method === 'select' ? '↑↓ choose · ↵ pick · esc cancel' : request.method === 'editor' ? '⌘↵ save · esc cancel' : '↵ confirm · esc cancel'}
          </span>
          <button className="button button-secondary compact" onClick={() => onRespond(request.method === 'confirm' ? { confirmed: false } : { cancelled: true })}>
            {request.method === 'confirm' ? 'No' : 'Cancel'}
          </button>
          {request.method !== 'select' && (
            <button className="button button-primary compact" onClick={submit}>
              {request.method === 'confirm' ? 'Yes' : request.method === 'editor' ? 'Save' : 'OK'}
            </button>
          )}
        </footer>
      </section>
    </article>
  )
}

interface ExtensionUiPanelProps {
  ui: ExtensionUiState
  placement: ExtensionUiWidgetPlacement
}

/** Widgets and (above the editor) status texts published by extensions. */
export function ExtensionUiPanel({ ui, placement }: ExtensionUiPanelProps): React.JSX.Element | null {
  const widgets = Object.entries(ui.widgets).filter(([, widget]) => widget.placement === placement)
  const statuses = placement === 'aboveEditor' ? Object.entries(ui.statuses) : []
  if (widgets.length === 0 && statuses.length === 0) return null
  return (
    <div className={`extension-ui-panel ${placement === 'belowEditor' ? 'is-below' : ''}`}>
      {widgets.map(([key, widget]) => (
        <pre className="extension-widget" key={key}>{widget.lines.join('\n')}</pre>
      ))}
      {statuses.length > 0 && (
        <div className="extension-status-line" aria-label="Extension status">
          <Puzzle size={10} />
          {statuses.map(([key, text]) => <span key={key}>{text}</span>)}
        </div>
      )}
    </div>
  )
}

const NOTICE_ICONS: Record<ExtensionUiNotifyType, React.JSX.Element> = {
  info: <Info size={13} />,
  warning: <AlertTriangle size={13} />,
  error: <AlertTriangle size={13} />
}

function ExtensionToast({ notice, onDismiss }: { notice: ExtensionNotice; onDismiss: () => void }): React.JSX.Element {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, 6_000)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dismiss timer runs once per toast
  }, [])
  return (
    <div className={`extension-toast is-${notice.notifyType}`} role="status">
      {NOTICE_ICONS[notice.notifyType] ?? <Bell size={13} />}
      <div>
        {notice.threadTitle && <strong>{notice.threadTitle}</strong>}
        <span>{notice.message}</span>
      </div>
      <button onClick={onDismiss} aria-label="Dismiss notification"><X size={11} /></button>
    </div>
  )
}

interface ExtensionUiToastsProps {
  notices: ExtensionNotice[]
  onDismiss: (key: number) => void
}

export function ExtensionUiToasts({ notices, onDismiss }: ExtensionUiToastsProps): React.JSX.Element | null {
  if (notices.length === 0) return null
  return (
    <div className="extension-toasts" aria-live="polite">
      {notices.map((notice) => (
        <ExtensionToast key={notice.key} notice={notice} onDismiss={() => onDismiss(notice.key)} />
      ))}
    </div>
  )
}
