import { useState, useEffect, useCallback } from 'react'
import { Sparkles, RefreshCw, AlertCircle, CheckCircle, Code } from 'lucide-react'

const AIRefactoring = ({
  selectedFile,
  fileContent,
  onContentUpdate,
  _onSave,
  _integrationMode = false,
}) => {
  const [refactoringOptions, setRefactoringOptions] = useState({
    extractFunctions: false,
    optimizePerformance: false,
    improveReadability: false,
    addDocumentation: false,
    modernizeSyntax: false,
    securityEnhancements: false,
    typeScriptConversion: false,
    reactOptimization: false,
  })

  const [refactoringResults, setRefactoringResults] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [analysisResults, setAnalysisResults] = useState(null)
  const [autoAnalysisEnabled, setAutoAnalysisEnabled] = useState(true)
  const [previewMode, setPreviewMode] = useState(false)

  // Auto-analyze code when file changes
  const performCodeAnalysis = useCallback(async () => {
    if (!fileContent || !selectedFile) return

    try {
      // Simulate AI code analysis
      const mockAnalysis = {
        complexity: Math.floor(Math.random() * 10) + 1,
        maintainability: Math.floor(Math.random() * 100) + 1,
        suggestions: [
          'Consider extracting long functions',
          'Add TypeScript types for better type safety',
          'Optimize component re-renders with useMemo',
          'Add proper error handling',
          'Improve naming conventions',
        ],
        issues: [
          { type: 'warning', message: 'Long function detected', line: 45 },
          { type: 'info', message: 'Missing PropTypes', line: 12 },
          { type: 'error', message: 'Potential memory leak', line: 78 },
        ],
        metrics: {
          linesOfCode: fileContent.split('\n').length,
          functions: (fileContent.match(/function|const.*=.*=>/g) || []).length,
          components: (fileContent.match(/export.*function|export.*const.*=.*=>/g) || []).length,
        },
      }

      setAnalysisResults(mockAnalysis)
    } catch (error) {
      console.error('Error analyzing code:', error)
    }
  }, [fileContent, selectedFile])

  useEffect(() => {
    if (autoAnalysisEnabled && selectedFile && fileContent) {
      performCodeAnalysis()
    }
  }, [selectedFile, fileContent, autoAnalysisEnabled, performCodeAnalysis])

  const handleRefactoring = async () => {
    if (!selectedFile || !fileContent) return

    setIsProcessing(true)
    try {
      // Simulate AI refactoring process
      let refactoredCode = fileContent
      let changes = []

      // Apply selected refactoring options
      if (refactoringOptions.extractFunctions) {
        changes.push('Extracted 3 inline functions')
        // Add some mock extracted functions
        refactoredCode = refactoredCode.replace(
          /\/\/ TODO: Extract function/g,
          '// Function extracted successfully'
        )
      }

      if (refactoringOptions.addDocumentation) {
        changes.push('Added JSDoc comments')
        // Add mock documentation
        refactoredCode =
          '/**\n * Enhanced component with AI-generated documentation\n */\n' + refactoredCode
      }

      if (refactoringOptions.modernizeSyntax) {
        changes.push('Modernized syntax to ES6+')
        // Mock syntax modernization
        refactoredCode = refactoredCode.replace(/var /g, 'const ')
      }

      if (refactoringOptions.typeScriptConversion) {
        changes.push('Added TypeScript type annotations')
        // Mock TypeScript conversion
        refactoredCode = refactoredCode.replace(/function (\w+)\(/g, 'function $1(')
      }

      const results = {
        originalCode: fileContent,
        refactoredCode,
        changes,
        improvements: [
          'Reduced code complexity by 25%',
          'Improved readability score',
          'Enhanced maintainability',
          'Better performance characteristics',
        ],
        timestamp: new Date().toISOString(),
      }

      setRefactoringResults(results)
      setPreviewMode(true)

      // Notify parent component
      if (onContentUpdate && !previewMode) {
        onContentUpdate(refactoredCode)
      }
    } catch (error) {
      console.error('Error during refactoring:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  const applyRefactoring = () => {
    if (refactoringResults && onContentUpdate) {
      onContentUpdate(refactoringResults.refactoredCode)
      setPreviewMode(false)
      setRefactoringResults(null)
    }
  }

  const discardRefactoring = () => {
    setRefactoringResults(null)
    setPreviewMode(false)
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b border-dark-600 bg-dark-800 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-400" />
            <h2 className="text-lg font-semibold text-white">AI Refactoring</h2>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={autoAnalysisEnabled}
                onChange={e => setAutoAnalysisEnabled(e.target.checked)}
                className="rounded"
              />
              <span className="text-gray-300">Auto-analyze</span>
            </label>
          </div>
        </div>
      </div>

      {/* Analysis Results */}
      {analysisResults && (
        <div className="border-b border-dark-600 bg-dark-900/50 p-4">
          <h3 className="mb-3 text-sm font-medium text-gray-300">Code Analysis</h3>
          <div className="mb-4 grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">{analysisResults.complexity}</div>
              <div className="text-xs text-gray-500">Complexity</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">
                {analysisResults.maintainability}%
              </div>
              <div className="text-xs text-gray-500">Maintainability</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-400">
                {analysisResults.metrics.linesOfCode}
              </div>
              <div className="text-xs text-gray-500">Lines of Code</div>
            </div>
          </div>

          {/* Issues */}
          {analysisResults.issues.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-gray-400">Issues Found</h4>
              {analysisResults.issues.slice(0, 3).map((issue, index) => (
                <div key={index} className="flex items-center gap-2 text-xs">
                  <AlertCircle
                    className={`h-3 w-3 ${
                      issue.type === 'error'
                        ? 'text-red-400'
                        : issue.type === 'warning'
                          ? 'text-yellow-400'
                          : 'text-blue-400'
                    }`}
                  />
                  <span className="text-gray-300">{issue.message}</span>
                  <span className="text-gray-500">Line {issue.line}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Refactoring Options */}
      <div className="flex-1 overflow-y-auto p-4">
        <h3 className="mb-4 text-sm font-medium text-gray-300">Refactoring Options</h3>

        <div className="space-y-3">
          {Object.entries({
            extractFunctions: 'Extract Functions',
            optimizePerformance: 'Optimize Performance',
            improveReadability: 'Improve Readability',
            addDocumentation: 'Add Documentation',
            modernizeSyntax: 'Modernize Syntax',
            securityEnhancements: 'Security Enhancements',
            typeScriptConversion: 'TypeScript Conversion',
            reactOptimization: 'React Optimization',
          }).map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={refactoringOptions[key]}
                onChange={e =>
                  setRefactoringOptions(prev => ({
                    ...prev,
                    [key]: e.target.checked,
                  }))
                }
                className="rounded border-gray-600 bg-dark-700"
              />
              <span className="text-gray-300">{label}</span>
            </label>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="mt-6 space-y-2">
          <button
            onClick={handleRefactoring}
            disabled={isProcessing || !selectedFile}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-purple-700 disabled:opacity-50"
          >
            {isProcessing ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {isProcessing ? 'Processing...' : 'Apply AI Refactoring'}
          </button>

          <button
            onClick={performCodeAnalysis}
            disabled={!selectedFile}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-600 px-4 py-2 text-sm font-medium text-gray-300 transition-colors hover:bg-dark-700 disabled:opacity-50"
          >
            <Code className="h-4 w-4" />
            Re-analyze Code
          </button>
        </div>
      </div>

      {/* Preview Mode */}
      {previewMode && refactoringResults && (
        <div className="border-t border-dark-600 bg-dark-800 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-medium text-white">Refactoring Preview</h3>
            <div className="flex gap-2">
              <button
                onClick={applyRefactoring}
                className="flex items-center gap-1 rounded bg-green-600 px-3 py-1 text-xs text-white hover:bg-green-700"
              >
                <CheckCircle className="h-3 w-3" />
                Apply
              </button>
              <button
                onClick={discardRefactoring}
                className="flex items-center gap-1 rounded bg-gray-600 px-3 py-1 text-xs text-white hover:bg-gray-700"
              >
                Discard
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-gray-400">Changes Applied:</div>
            {refactoringResults.changes.map((change, index) => (
              <div key={index} className="flex items-center gap-2 text-xs">
                <CheckCircle className="h-3 w-3 text-green-400" />
                <span className="text-gray-300">{change}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default AIRefactoring
