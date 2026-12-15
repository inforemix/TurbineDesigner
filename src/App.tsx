import { useEffect, useState } from 'react'
import { useTurbineStore } from './stores/turbineStore'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Header from './components/ui/Header'
import SculpturePanel from './components/ui/SculpturePanel'
import KaleidoscopeCanvas from './components/canvas/KaleidoscopeCanvas'
import TurbineViewer from './components/viewer/TurbineViewer'
import ParameterPanel from './components/ui/ParameterPanel'
import PresetBrowser from './components/ui/PresetBrowser'
import BladeSectionStacker from './components/ui/BladeSectionStacker'
import PuzzleHUD from './components/puzzle/PuzzleHUD'
import Celebration from './components/puzzle/Celebration'
import BladeSectionEditor from './components/editor/BladeSectionEditor'
import CentralController from './components/ui/CentralController'
import AirfoilSelector from './components/ui/AirfoilSelector'
import PhysicsDashboard from './components/ui/PhysicsDashboard'
import OnboardingModal from './components/ui/OnboardingModal'
import ReferenceStudio from './components/ui/ReferenceStudio'
import { TooltipProvider } from './components/ui/tooltip'
import { ScrollArea } from './components/ui/scroll-area'
import { Button } from './components/ui/button'

export default function App() {
  const { mode, updatePhysics, sculptureModel } = useTurbineStore()
  const isCore = mode === 'core'
  const isStudio = mode === 'studio'
  const isDrawing = mode === 'draw'
  const isFocused = isCore || isStudio
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)
  useEffect(() => {
    updatePhysics()
  }, [updatePhysics])

  return (
    <TooltipProvider>
      <div className="w-full h-full flex flex-col bg-background text-foreground">
        <Header />
        <main className={`flex min-h-0 flex-1 overflow-hidden ${isFocused ? 'flex-col md:flex-row' : ''}`}>
          {/* Desktop Left Sidebar */}
          {!isFocused && leftOpen && (
            <>
              <div className="hidden md:flex md:flex-col w-56 lg:w-64 bg-card border-r border-border shrink-0">
                <ScrollArea className="flex-1">
                  <div className="p-3 lg:p-4 space-y-5 lg:space-y-6">
                    <PresetBrowser />
                    <div className="border-t border-border pt-5 lg:pt-6">
                      <BladeSectionStacker />
                    </div>
                  </div>
                </ScrollArea>
              </div>

              {/* Collapse button for left sidebar */}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setLeftOpen(false)}
                className="hidden md:flex h-12 w-8 p-0 rounded-none border-r border-border hover:bg-primary/10 shrink-0"
                title="Collapse sidebar"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </>
          )}

          {/* Expand button for left sidebar when collapsed */}
          {!isFocused && !leftOpen && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setLeftOpen(true)}
              className="hidden md:flex h-12 w-8 p-0 rounded-none border-r border-border hover:bg-primary/10 shrink-0"
              title="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          )}

          {/* Main Canvas Area */}
          <div className="flex-1 flex flex-col overflow-hidden p-2 sm:p-3 md:p-3 lg:p-4 gap-2 sm:gap-3 min-w-0">
            <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-border bg-background">
              {/* Keep one sized scene mounted so every model view uses the current geometry. */}
              <div className={`absolute inset-0 ${isDrawing ? 'invisible pointer-events-none' : ''}`} aria-hidden={isDrawing}>
                <TurbineViewer core={isCore} active={!isDrawing} />
              </div>
              {isDrawing && (
                <div className="absolute inset-0">
                  <KaleidoscopeCanvas />
                  <PuzzleHUD />
                  <CentralController />
                  <CanvasHint text="Click to add · Drag to reshape · Ctrl+Z undo" />
                </div>
              )}
              {isStudio && <CanvasHint text="Drag to orbit · Sliders reshape this sculpture" />}
              {mode === 'view' && !sculptureModel && <CanvasHint text="Drag to orbit · Scroll to zoom · Auto-rotates when idle" />}
              {(mode === 'view' || mode === 'core') && sculptureModel && <CanvasHint text="Studio model is on · Open Studio to edit or clear it" />}
            </div>

            {!isFocused && (
              <div className="md:hidden shrink-0">
                <MobilePresetDrawer />
              </div>
            )}
          </div>

          {isCore && (
            <div className="max-h-[45%] shrink-0 overflow-y-auto md:max-h-none md:w-80 xl:w-88">
              <SculpturePanel />
            </div>
          )}

          {isStudio && (
            <div className="max-h-[46%] shrink-0 overflow-y-auto md:max-h-none md:w-80 xl:w-96">
              <ReferenceStudio />
            </div>
          )}

          {/* Desktop Right Sidebar */}
          {!isFocused && rightOpen && (
            <>
              {/* Collapse button for right sidebar */}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setRightOpen(false)}
                className="hidden lg:flex h-12 w-8 p-0 rounded-none border-l border-border hover:bg-primary/10 shrink-0"
                title="Collapse sidebar"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>

              <div className="hidden lg:flex lg:flex-col w-72 xl:w-80 bg-card border-l border-border shrink-0">
                <ScrollArea className="flex-1">
                  <div className="p-3 xl:p-4 space-y-5 xl:space-y-6">
                    <ParameterPanel />
                    <div className="border-t border-border pt-5 xl:pt-6">
                      <AirfoilSelector />
                    </div>
                    {mode === 'draw' && (
                      <div className="border-t border-border pt-5 xl:pt-6">
                        <BladeSectionEditor />
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>
            </>
          )}

          {/* Expand button for right sidebar when collapsed */}
          {!isFocused && !rightOpen && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setRightOpen(true)}
              className="hidden lg:flex h-12 w-8 p-0 rounded-none border-l border-border hover:bg-primary/10 shrink-0"
              title="Expand sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
        </main>

        {!isFocused && <MobileBottomBar />}

        {/* Overlays */}
        {/* Challenges feature - hidden for v1 release, might add back later */}
        {/* {showChallengeList && <ChallengeList />} */}
        <Celebration />
        <OnboardingModal />
      </div>
    </TooltipProvider>
  )
}

function CanvasHint({ text }: { text: string }) {
  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none z-10 px-2 w-full flex justify-center">
      <div className="bg-card/90 backdrop-blur-md rounded-full px-3 sm:px-4 py-1.5 sm:py-2 border border-border text-[9px] sm:text-[10px] text-muted-foreground shadow-lg whitespace-nowrap">
        {text}
      </div>
    </div>
  )
}

function MobilePresetDrawer() {
  const [open, setOpen] = useState(false)

  return (
    <div className="relative">
      <Button
        onClick={() => setOpen(!open)}
        variant="outline"
        className="w-full font-semibold text-sm h-10 border-border"
      >
        {open ? '✕ Hide Presets' : '📋 Show Presets'}
      </Button>
      {open && (
        <div className="absolute bottom-12 left-0 right-0 bg-card border border-border rounded-lg shadow-xl p-4 z-50 max-h-[60vh] overflow-y-auto">
          <PresetBrowser />
        </div>
      )}
    </div>
  )
}

function MobileBottomBar() {
  const { mode } = useTurbineStore()
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'params' | 'airfoil' | 'section' | 'blades' | 'physics'>('params')

  const tabs = mode === 'draw'
    ? [
        { id: 'params' as const, label: 'Params' },
        { id: 'airfoil' as const, label: 'Airfoil' },
        { id: 'section' as const, label: 'Section' },
        { id: 'blades' as const, label: 'Blades' },
      ]
    : [
        { id: 'params' as const, label: 'Params' },
        { id: 'airfoil' as const, label: 'Airfoil' },
        { id: 'physics' as const, label: 'Physics' },
      ]

  return (
    <div className="lg:hidden border-t border-border bg-card/90 backdrop-blur-md shrink-0">
      {/* Toggle bar */}
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-1 px-2">
        <Button variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)} className="h-9 px-2 text-xs">
          {open ? 'Hide' : 'Show'} controls
        </Button>
        {open && (
          <div className="flex flex-wrap gap-1">
            {tabs.map(tab => (
              <Button
                key={tab.id}
                variant="outline"
                aria-pressed={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="h-8 px-2 text-[10px] aria-pressed:border-teal/40 aria-pressed:bg-teal/10 aria-pressed:text-teal aria-pressed:hover:bg-teal/20"
              >
                {tab.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Panel content */}
      {open && (
        <div className="max-h-[45vh] overflow-y-auto border-t border-border p-3 sm:p-4">
          {activeTab === 'params' && <ParameterPanel />}
          {activeTab === 'airfoil' && <AirfoilSelector />}
          {activeTab === 'section' && mode === 'draw' && <BladeSectionEditor />}
          {activeTab === 'blades' && mode === 'draw' && <BladeSectionStacker />}
          {activeTab === 'physics' && mode === 'view' && <PhysicsDashboard />}
        </div>
      )}
    </div>
  )
}

