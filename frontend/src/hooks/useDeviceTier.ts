'use client'

import { useEffect, useState } from 'react'

export type DeviceTier = 'high' | 'medium' | 'low'

/**
 * Detect device capability for hologram rendering.
 * - high: desktop with dedicated GPU, full effects
 * - medium: mobile or integrated GPU, reduced particles
 * - low: weak device or prefers-reduced-motion, CSS fallback
 */
export function useDeviceTier(): DeviceTier {
  const [tier, setTier] = useState<DeviceTier>('medium')

  useEffect(() => {
    // Respect user preference first
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    if (prefersReducedMotion) {
      setTier('low')
      return
    }

    // Check for WebGL support
    const canvas = document.createElement('canvas')
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')

    if (!gl) {
      setTier('low')
      return
    }

    // Rough heuristic: mobile devices get medium, small screens get medium
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    const isSmallScreen = window.innerWidth < 768

    if (isMobile || isSmallScreen) {
      setTier('medium')
    } else {
      setTier('high')
    }
  }, [])

  return tier
}