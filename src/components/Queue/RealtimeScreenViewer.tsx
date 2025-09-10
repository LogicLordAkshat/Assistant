import React, { useState, useRef, useCallback, useEffect } from "react"
import { Camera, Square, Play, Pause, Timer, Eye } from "lucide-react"

interface RealtimeScreenViewerProps {
  onFrameCapture: (dataUrl: string) => void
  isVisible: boolean
}

const RealtimeScreenViewer: React.FC<RealtimeScreenViewerProps> = ({
  onFrameCapture,
  isVisible
}) => {
  const [isStreaming, setIsStreaming] = useState(false)
  const [isCapturing, setIsCapturing] = useState(false)
  const [error, setError] = useState<string>("")
  const [currentScreenshot, setCurrentScreenshot] = useState<string>("")
  const [countdown, setCountdown] = useState(0)

  const captureTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null)


  // Start countdown and capture after 4 seconds
  const startCapture = useCallback(async () => {
    try {
      setError("")
      setIsStreaming(true)
      setIsCapturing(false)
      setCountdown(4)

      // Start countdown
      countdownIntervalRef.current = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            return 0
          }
          return prev - 1
        })
      }, 1000)

      // Capture after 4 seconds
      captureTimeoutRef.current = setTimeout(async () => {
        setIsCapturing(true)
        await captureScreenshot()
        setIsStreaming(false)
        setIsCapturing(false)
        
        // Clear countdown
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current)
          countdownIntervalRef.current = null
        }
      }, 4000)

    } catch (err: any) {
      console.error("Error starting capture:", err)
      setError(`Failed to start capture: ${err.message || 'Unknown error'}`)
      setIsStreaming(false)
      setIsCapturing(false)
    }
  }, [])

  // Capture screenshot function
  const captureScreenshot = useCallback(async () => {
    try {
      const result = await window.electronAPI.invoke("take-screenshot") as { path: string; preview: string }
      if (result && result.preview) {
        setCurrentScreenshot(result.preview)
        onFrameCapture(result.preview)
      }
    } catch (err) {
      console.error("Error taking screenshot:", err)
      setError("Failed to capture screenshot")
    }
  }, [onFrameCapture])

  // Stop capture and reset
  const stopCapture = useCallback(() => {
    if (captureTimeoutRef.current) {
      clearTimeout(captureTimeoutRef.current)
      captureTimeoutRef.current = null
    }
    
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current)
      countdownIntervalRef.current = null
    }

    setIsStreaming(false)
    setIsCapturing(false)
    setCountdown(0)
    setCurrentScreenshot("")
  }, [])

  // Manual screenshot capture
  const captureFrame = useCallback(async () => {
    setIsCapturing(true)
    await captureScreenshot()
    setIsCapturing(false)
  }, [captureScreenshot])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (captureTimeoutRef.current) {
        clearTimeout(captureTimeoutRef.current)
      }
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current)
      }
    }
  }, [])

  if (!isVisible) return null

  return (
    <div className="w-full space-y-4">
      {/* Info Text */}
      {!isStreaming && !currentScreenshot && (
        <div className="space-y-2">
          <p className="text-sm text-gray-600">
            Click "Start Live View" to capture your screen after 4 seconds and analyze it with AI.
          </p>
          <p className="text-xs text-gray-500">
            This will take a single screenshot and use Gemini to analyze what's on your screen.
          </p>
        </div>
      )}

      {/* Countdown Display */}
      {isStreaming && countdown > 0 && (
        <div className="space-y-2">
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Timer size={16} className="text-blue-600" />
              <span className="text-sm font-medium text-blue-800">Preparing to Capture</span>
            </div>
            <p className="text-xs text-blue-600">
              Capturing your screen in {countdown} second{countdown !== 1 ? 's' : ''}...
            </p>
            <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-1000"
                style={{ width: `${((4 - countdown) / 4) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
      )}

      {/* Capturing Display */}
      {isCapturing && (
        <div className="space-y-2">
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Camera size={16} className="text-green-600" />
              <span className="text-sm font-medium text-green-800">Capturing Screen</span>
            </div>
            <p className="text-xs text-green-600">
              Taking screenshot and analyzing with AI...
            </p>
          </div>
        </div>
      )}

      {/* Screenshot Result Display */}
      {currentScreenshot && !isStreaming && !isCapturing && (
        <div className="space-y-2">
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Eye size={16} className="text-green-600" />
              <span className="text-sm font-medium text-green-800">Screenshot Captured</span>
            </div>
            <p className="text-xs text-green-600">
              AI is analyzing this screenshot...
            </p>
          </div>

          {/* Screenshot Preview */}
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <img
              src={currentScreenshot}
              alt="Captured screen view"
              className="w-full h-48 object-cover"
            />
            <div className="p-2 bg-gray-50 text-xs text-gray-600 text-center">
              Captured screenshot - AI analysis in progress
            </div>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex gap-2">
        {!isStreaming && !currentScreenshot ? (
          <button
            onClick={startCapture}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            disabled={isCapturing}
          >
            <Timer size={16} />
            Start Live View
          </button>
        ) : isStreaming ? (
          <button
            onClick={stopCapture}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            <Square size={16} />
            Cancel
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={captureFrame}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              disabled={isCapturing}
            >
              <Camera size={16} />
              {isCapturing ? "Capturing..." : "Capture Again"}
            </button>
            <button
              onClick={() => {
                setCurrentScreenshot("")
                setCountdown(0)
              }}
              className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              <Square size={16} />
              Reset
            </button>
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Status */}
      {isStreaming && countdown > 0 && (
        <div className="text-sm text-gray-600">
          Preparing to capture your screen in {countdown} second{countdown !== 1 ? 's' : ''}...
        </div>
      )}
      {isCapturing && (
        <div className="text-sm text-gray-600">
          Capturing screenshot and analyzing with AI...
        </div>
      )}
    </div>
  )
}

export default RealtimeScreenViewer
