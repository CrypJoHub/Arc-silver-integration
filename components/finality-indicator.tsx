'use client'

import { useEffect, useState } from 'react'
import { Zap } from 'lucide-react'

interface FinalityIndicatorProps {
  startTime: number
  isComplete: boolean
}

export function FinalityIndicator({ startTime, isComplete }: FinalityIndicatorProps) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (isComplete) return

    const interval = setInterval(() => {
      setElapsed(Date.now() - startTime)
    }, 10) // Update every 10ms for smooth animation

    return () => clearInterval(interval)
  }, [startTime, isComplete])

  const formatTime = (ms: number) => {
    if (ms < 1000) {
      return `${ms}ms`
    }
    return `${(ms / 1000).toFixed(2)}s`
  }

  return (
    <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
      isComplete 
        ? 'bg-success/10 text-success' 
        : 'bg-accent/10 text-accent'
    }`}>
      <Zap className={`h-4 w-4 ${!isComplete ? 'animate-pulse' : ''}`} />
      <span className="tabular-nums font-mono">
        {formatTime(isComplete ? elapsed : elapsed)}
      </span>
      {isComplete && (
        <span className="text-xs opacity-80">finalized</span>
      )}
    </div>
  )
}

// Hook for tracking finality
export function useFinalityTimer() {
  const [isTracking, setIsTracking] = useState(false)
  const [startTime, setStartTime] = useState(0)
  const [finalTime, setFinalTime] = useState(0)
  const [isComplete, setIsComplete] = useState(false)

  const start = () => {
    setStartTime(Date.now())
    setIsTracking(true)
    setIsComplete(false)
    setFinalTime(0)
  }

  const complete = () => {
    setFinalTime(Date.now() - startTime)
    setIsComplete(true)
    setIsTracking(false)
  }

  const reset = () => {
    setStartTime(0)
    setFinalTime(0)
    setIsTracking(false)
    setIsComplete(false)
  }

  return {
    isTracking,
    startTime,
    finalTime,
    isComplete,
    start,
    complete,
    reset,
  }
}
