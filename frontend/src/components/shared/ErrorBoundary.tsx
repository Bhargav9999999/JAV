'use client'

import { Component, type ReactNode } from 'react'

interface Props { children: ReactNode; fallback?: ReactNode }
interface State { hasError: boolean; error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? (
        <div className="p-6 m-4 bg-red-950/30 border border-red-900 rounded-lg">
          <p className="text-sm text-red-400">Something went wrong.</p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-2 text-xs text-cyan-400 hover:text-cyan-300"
          >
            Try again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}