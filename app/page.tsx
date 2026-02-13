'use client'

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import type { AIAgentResponse } from '@/lib/aiAgent'
import { FiTarget, FiClock, FiTrendingUp, FiAlertCircle, FiPlus, FiTrash2, FiActivity, FiSun, FiMoon, FiCoffee, FiEdit2, FiCheck, FiX, FiLoader, FiInfo, FiHeart, FiZap } from 'react-icons/fi'
import { HiOutlineBeaker, HiOutlineFire, HiOutlineBolt, HiOutlineSparkles } from 'react-icons/hi2'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { cn } from '@/lib/utils'

const AGENT_ID = '698f178c47c0a2e88b6b1b82'

// ── TypeScript Interfaces ──

interface FoodItem {
  name: string
  portion: string
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  fiber_g: number
}

interface MealResponse {
  meal_type: string
  food_items: FoodItem[]
  total_calories: number
  total_protein_g: number
  total_carbs_g: number
  total_fat_g: number
  total_fiber_g: number
  health_tip: string
  daily_goal_calories: number
  remaining_calories: number
  message: string
}

interface LoggedMeal {
  id: string
  timestamp: string
  mealType: string
  foodInput: string
  data: MealResponse
}

// ── Sample Data ──

const SAMPLE_MEALS: LoggedMeal[] = [
  {
    id: 'sample-1',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    mealType: 'breakfast',
    foodInput: '2 eggs, toast with butter, and orange juice',
    data: {
      meal_type: 'breakfast',
      food_items: [
        { name: 'Scrambled Eggs', portion: '2 large eggs', calories: 180, protein_g: 12, carbs_g: 2, fat_g: 14, fiber_g: 0 },
        { name: 'Toast with Butter', portion: '1 slice with 1 tbsp butter', calories: 165, protein_g: 3, carbs_g: 15, fat_g: 11, fiber_g: 1 },
        { name: 'Orange Juice', portion: '1 cup (240ml)', calories: 112, protein_g: 2, carbs_g: 26, fat_g: 0, fiber_g: 0 },
      ],
      total_calories: 457,
      total_protein_g: 17,
      total_carbs_g: 43,
      total_fat_g: 25,
      total_fiber_g: 1,
      health_tip: 'Adding some spinach or tomatoes to your eggs would boost your vitamin and fiber intake.',
      daily_goal_calories: 2000,
      remaining_calories: 1543,
      message: 'Breakfast logged successfully! A solid start to your day.',
    },
  },
  {
    id: 'sample-2',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    mealType: 'lunch',
    foodInput: 'Grilled chicken salad with ranch dressing',
    data: {
      meal_type: 'lunch',
      food_items: [
        { name: 'Grilled Chicken Breast', portion: '6 oz (170g)', calories: 280, protein_g: 52, carbs_g: 0, fat_g: 6, fiber_g: 0 },
        { name: 'Mixed Greens Salad', portion: '2 cups', calories: 20, protein_g: 2, carbs_g: 4, fat_g: 0, fiber_g: 2 },
        { name: 'Ranch Dressing', portion: '2 tbsp', calories: 130, protein_g: 1, carbs_g: 2, fat_g: 13, fiber_g: 0 },
      ],
      total_calories: 430,
      total_protein_g: 55,
      total_carbs_g: 6,
      total_fat_g: 19,
      total_fiber_g: 2,
      health_tip: 'Try a vinaigrette dressing to cut calories while keeping great flavor.',
      daily_goal_calories: 2000,
      remaining_calories: 1113,
      message: 'Great lunch choice! High protein and low carbs.',
    },
  },
  {
    id: 'sample-3',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    mealType: 'snack',
    foodInput: 'Apple with peanut butter',
    data: {
      meal_type: 'snack',
      food_items: [
        { name: 'Apple', portion: '1 medium', calories: 95, protein_g: 0, carbs_g: 25, fat_g: 0, fiber_g: 4 },
        { name: 'Peanut Butter', portion: '2 tbsp', calories: 188, protein_g: 7, carbs_g: 7, fat_g: 16, fiber_g: 2 },
      ],
      total_calories: 283,
      total_protein_g: 7,
      total_carbs_g: 32,
      total_fat_g: 16,
      total_fiber_g: 6,
      health_tip: 'Apples with peanut butter is a well-balanced snack combining fiber, healthy fats, and protein.',
      daily_goal_calories: 2000,
      remaining_calories: 830,
      message: 'Snack tracked! A nutritious mid-day choice.',
    },
  },
]

// ── Helpers ──

function getMealColor(mealType: string): string {
  switch (mealType?.toLowerCase()) {
    case 'breakfast': return 'bg-amber-500/20 text-amber-400 border-amber-500/30'
    case 'lunch': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    case 'dinner': return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    case 'snack': return 'bg-purple-500/20 text-purple-400 border-purple-500/30'
    default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30'
  }
}

function getMealIcon(mealType: string) {
  switch (mealType?.toLowerCase()) {
    case 'breakfast': return <FiSun className="w-3.5 h-3.5" />
    case 'lunch': return <FiCoffee className="w-3.5 h-3.5" />
    case 'dinner': return <FiMoon className="w-3.5 h-3.5" />
    case 'snack': return <FiZap className="w-3.5 h-3.5" />
    default: return <FiActivity className="w-3.5 h-3.5" />
  }
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

// ── Circular Progress Component ──

function CircularProgress({ value, max, size = 180, strokeWidth = 12 }: { value: number; max: number; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const percentage = Math.min((value / Math.max(max, 1)) * 100, 100)
  const strokeDashoffset = circumference - (percentage / 100) * circumference
  const isOver = value > max

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="currentColor" strokeWidth={strokeWidth} fill="none" className="text-gray-700/50" />
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="url(#calGradient)" strokeWidth={strokeWidth} fill="none" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} className="transition-all duration-700 ease-out" />
        <defs>
          <linearGradient id="calGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isOver ? '#ef4444' : '#10b981'} />
            <stop offset="100%" stopColor={isOver ? '#f97316' : '#34d399'} />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={cn("text-3xl font-bold", isOver ? "text-red-400" : "text-emerald-400")}>{value}</span>
        <span className="text-xs text-gray-400">of {max} kcal</span>
      </div>
    </div>
  )
}

// ── Macro Card Component ──

function MacroCard({ label, value, max, unit, color, icon }: { label: string; value: number; max: number; unit: string; color: string; icon: React.ReactNode }) {
  const percentage = Math.min((value / Math.max(max, 1)) * 100, 100)
  return (
    <Card className="bg-gray-800/60 border-gray-700/50 hover:border-gray-600/50 transition-all duration-300">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className={cn("p-1.5 rounded-md", color)}>{icon}</div>
          <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">{label}</span>
        </div>
        <div className="flex items-baseline gap-1 mb-2">
          <span className="text-2xl font-bold text-white">{value}</span>
          <span className="text-xs text-gray-500">{unit}</span>
        </div>
        <Progress value={percentage} className="h-1.5 bg-gray-700/50" />
        <div className="flex justify-between mt-1">
          <span className="text-[10px] text-gray-500">{Math.round(percentage)}%</span>
          <span className="text-[10px] text-gray-500">{max}{unit} goal</span>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Meal Card Component ──

function MealCard({ meal, onRemove }: { meal: LoggedMeal; onRemove: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const foodItems = Array.isArray(meal.data?.food_items) ? meal.data.food_items : []

  return (
    <Card className="bg-gray-800/60 border-gray-700/50 hover:border-gray-600/50 transition-all duration-300 overflow-hidden">
      <CardHeader className="p-4 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className={cn("flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium capitalize border", getMealColor(meal.mealType))}>
              {getMealIcon(meal.mealType)}
              {meal.mealType || 'meal'}
            </Badge>
            <span className="text-xs text-gray-500 flex items-center gap-1">
              <FiClock className="w-3 h-3" />
              {meal.timestamp}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/20 text-xs font-semibold">
              {meal.data?.total_calories ?? 0} kcal
            </Badge>
            <Button variant="ghost" size="sm" onClick={() => onRemove(meal.id)} className="h-7 w-7 p-0 text-gray-500 hover:text-red-400 hover:bg-red-500/10">
              <FiTrash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
        <p className="text-sm text-gray-300 mt-2 italic">&quot;{meal.foodInput}&quot;</p>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)} className="text-xs text-gray-400 hover:text-gray-200 px-0 mb-2 h-auto py-1">
          {expanded ? 'Hide details' : `Show ${foodItems.length} item${foodItems.length !== 1 ? 's' : ''}`}
          <FiTrendingUp className="w-3 h-3 ml-1" />
        </Button>
        {expanded && (
          <div className="space-y-3 animate-in fade-in duration-300">
            {foodItems.length > 0 && (
              <div className="rounded-lg border border-gray-700/50 overflow-hidden">
                <div className="grid grid-cols-7 gap-1 text-[10px] font-medium text-gray-400 uppercase tracking-wider bg-gray-900/50 px-3 py-2">
                  <span className="col-span-2">Food</span>
                  <span>Portion</span>
                  <span className="text-right">Cal</span>
                  <span className="text-right">Prot</span>
                  <span className="text-right">Carb</span>
                  <span className="text-right">Fat</span>
                </div>
                {foodItems.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-7 gap-1 text-xs text-gray-300 px-3 py-2 border-t border-gray-700/30 hover:bg-gray-700/20 transition-colors">
                    <span className="col-span-2 font-medium text-white truncate">{item?.name ?? 'Unknown'}</span>
                    <span className="text-gray-400 truncate">{item?.portion ?? '-'}</span>
                    <span className="text-right font-semibold text-emerald-400">{item?.calories ?? 0}</span>
                    <span className="text-right">{item?.protein_g ?? 0}g</span>
                    <span className="text-right">{item?.carbs_g ?? 0}g</span>
                    <span className="text-right">{item?.fat_g ?? 0}g</span>
                  </div>
                ))}
              </div>
            )}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-blue-500/10 rounded-lg px-2 py-2">
                <div className="text-xs text-blue-400 font-semibold">{meal.data?.total_protein_g ?? 0}g</div>
                <div className="text-[10px] text-gray-500">Protein</div>
              </div>
              <div className="bg-orange-500/10 rounded-lg px-2 py-2">
                <div className="text-xs text-orange-400 font-semibold">{meal.data?.total_carbs_g ?? 0}g</div>
                <div className="text-[10px] text-gray-500">Carbs</div>
              </div>
              <div className="bg-yellow-500/10 rounded-lg px-2 py-2">
                <div className="text-xs text-yellow-400 font-semibold">{meal.data?.total_fat_g ?? 0}g</div>
                <div className="text-[10px] text-gray-500">Fat</div>
              </div>
              <div className="bg-green-500/10 rounded-lg px-2 py-2">
                <div className="text-xs text-green-400 font-semibold">{meal.data?.total_fiber_g ?? 0}g</div>
                <div className="text-[10px] text-gray-500">Fiber</div>
              </div>
            </div>
            {meal.data?.health_tip && (
              <div className="flex items-start gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3">
                <FiHeart className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-emerald-300">{renderMarkdown(meal.data.health_tip)}</div>
              </div>
            )}
            {meal.data?.message && (
              <p className="text-xs text-gray-400 italic">{meal.data.message}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ── Main Page Component ──

export default function Page() {
  // State
  const [meals, setMeals] = useState<LoggedMeal[]>([])
  const [foodInput, setFoodInput] = useState('')
  const [selectedMealType, setSelectedMealType] = useState('breakfast')
  const [dailyGoal, setDailyGoal] = useState(2000)
  const [isEditingGoal, setIsEditingGoal] = useState(false)
  const [goalInput, setGoalInput] = useState('2000')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)
  const [calorieThreshold, setCalorieThreshold] = useState(1800)
  const [thresholdInput, setThresholdInput] = useState('1800')
  const [alertEnabled, setAlertEnabled] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const sessionIdRef = useRef('')
  const [currentDate, setCurrentDate] = useState('')

  // Initialize session and date
  useEffect(() => {
    sessionIdRef.current = 'session-' + generateId()
    setCurrentDate(new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }))
  }, [])

  // Determine which meals to display (real vs sample)
  const displayMeals = showSampleData ? SAMPLE_MEALS : meals

  // Calculate totals
  const totals = useMemo(() => {
    return displayMeals.reduce(
      (acc, meal) => ({
        calories: acc.calories + (meal.data?.total_calories ?? 0),
        protein: acc.protein + (meal.data?.total_protein_g ?? 0),
        carbs: acc.carbs + (meal.data?.total_carbs_g ?? 0),
        fat: acc.fat + (meal.data?.total_fat_g ?? 0),
        fiber: acc.fiber + (meal.data?.total_fiber_g ?? 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
    )
  }, [displayMeals])

  const remaining = Math.max(dailyGoal - totals.calories, 0)
  const isOverGoal = totals.calories > dailyGoal
  const showThresholdAlert = alertEnabled && totals.calories >= calorieThreshold

  // Macro goals (reasonable defaults)
  const macroGoals = useMemo(() => ({
    protein: Math.round(dailyGoal * 0.3 / 4),
    carbs: Math.round(dailyGoal * 0.45 / 4),
    fat: Math.round(dailyGoal * 0.25 / 9),
    fiber: 30,
  }), [dailyGoal])

  // Parse agent response robustly
  const parseResponse = useCallback((result: AIAgentResponse): MealResponse | null => {
    if (!result?.success || !result?.response) return null

    let parsed: Record<string, unknown> | null = null

    // Path 1: Direct result object
    if (result.response.result && typeof result.response.result === 'object') {
      parsed = result.response.result as Record<string, unknown>
    }

    // Path 2: result might be a string that needs parsing
    if (!parsed && typeof result.response.result === 'string') {
      try {
        parsed = JSON.parse(result.response.result as string)
      } catch { /* ignore */ }
    }

    // Path 3: Check raw_response
    if (!parsed && result.raw_response) {
      try {
        const rawParsed = JSON.parse(result.raw_response)
        parsed = rawParsed?.result || rawParsed
      } catch { /* ignore */ }
    }

    // Path 4: Fields directly on result
    if (!parsed && (result.response.result as Record<string, unknown>)?.meal_type) {
      parsed = result.response.result as Record<string, unknown>
    }

    if (!parsed) return null

    return {
      meal_type: (parsed.meal_type as string) || 'snack',
      food_items: Array.isArray(parsed.food_items) ? (parsed.food_items as FoodItem[]) : [],
      total_calories: Number(parsed.total_calories) || 0,
      total_protein_g: Number(parsed.total_protein_g) || 0,
      total_carbs_g: Number(parsed.total_carbs_g) || 0,
      total_fat_g: Number(parsed.total_fat_g) || 0,
      total_fiber_g: Number(parsed.total_fiber_g) || 0,
      health_tip: (parsed.health_tip as string) || '',
      daily_goal_calories: Number(parsed.daily_goal_calories) || dailyGoal,
      remaining_calories: Number(parsed.remaining_calories) || 0,
      message: (parsed.message as string) || '',
    }
  }, [dailyGoal])

  // Handle form submission
  const handleTrack = useCallback(async () => {
    if (!foodInput.trim()) return
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    const message = `I had ${foodInput} for ${selectedMealType}. My daily calorie goal is ${dailyGoal} calories. Already consumed today: ${totals.calories} calories.`

    try {
      const result = await callAIAgent(message, AGENT_ID, {
        session_id: sessionIdRef.current,
      })

      const parsedData = parseResponse(result)
      if (parsedData) {
        const newMeal: LoggedMeal = {
          id: generateId(),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          mealType: parsedData.meal_type || selectedMealType,
          foodInput: foodInput,
          data: parsedData,
        }
        setMeals(prev => [...prev, newMeal])
        setFoodInput('')
      } else {
        setError('Could not parse the agent response. Please try again with a different description.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [foodInput, selectedMealType, dailyGoal, totals.calories, parseResponse])

  const handleRemoveMeal = useCallback((id: string) => {
    setMeals(prev => prev.filter(m => m.id !== id))
  }, [])

  const handleGoalSave = useCallback(() => {
    const val = parseInt(goalInput, 10)
    if (!isNaN(val) && val > 0 && val <= 10000) {
      setDailyGoal(val)
    } else {
      setGoalInput(String(dailyGoal))
    }
    setIsEditingGoal(false)
  }, [goalInput, dailyGoal])

  const handleThresholdSave = useCallback(() => {
    const val = parseInt(thresholdInput, 10)
    if (!isNaN(val) && val > 0 && val <= 10000) {
      setCalorieThreshold(val)
    } else {
      setThresholdInput(String(calorieThreshold))
    }
  }, [thresholdInput, calorieThreshold])

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-800 text-white">
      {/* ── Calorie Threshold Alert Banner ── */}
      {showThresholdAlert && (
        <div className="sticky top-0 z-50 bg-gradient-to-r from-red-900/90 via-orange-900/90 to-red-900/90 border-b border-red-500/30 backdrop-blur-sm">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
            <FiAlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 animate-pulse" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-200">Calorie Alert Triggered</p>
              <p className="text-xs text-red-300/80">You have consumed {totals.calories} kcal, exceeding your {calorieThreshold} kcal threshold by {totals.calories - calorieThreshold} kcal.</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setAlertEnabled(false)} className="text-red-300 hover:text-white hover:bg-red-500/20 h-7 px-2">
              <FiX className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* ── Header ── */}
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 shadow-lg shadow-emerald-500/20">
              <FiActivity className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-green-300 bg-clip-text text-transparent">CalTrack</h1>
              <p className="text-xs text-gray-400">{currentDate || 'Loading date...'}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {/* Daily Goal */}
            <div className="flex items-center gap-2">
              <FiTarget className="w-4 h-4 text-emerald-400" />
              {isEditingGoal ? (
                <div className="flex items-center gap-1">
                  <Input type="number" value={goalInput} onChange={(e) => setGoalInput(e.target.value)} className="w-20 h-7 text-xs bg-gray-800 border-gray-600 text-white" onKeyDown={(e) => e.key === 'Enter' && handleGoalSave()} autoFocus />
                  <Button variant="ghost" size="sm" onClick={handleGoalSave} className="h-7 w-7 p-0 text-emerald-400 hover:bg-emerald-500/10">
                    <FiCheck className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => { setIsEditingGoal(false); setGoalInput(String(dailyGoal)) }} className="h-7 w-7 p-0 text-gray-400 hover:bg-gray-700">
                    <FiX className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ) : (
                <button onClick={() => { setIsEditingGoal(true); setGoalInput(String(dailyGoal)) }} className="flex items-center gap-1.5 text-sm text-gray-300 hover:text-emerald-400 transition-colors group">
                  <span className="font-semibold">{dailyGoal}</span>
                  <span className="text-xs text-gray-500">kcal goal</span>
                  <FiEdit2 className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              )}
            </div>
            <Separator orientation="vertical" className="h-6 bg-gray-700" />
            {/* Sample Data Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">Sample Data</span>
              <Switch checked={showSampleData} onCheckedChange={setShowSampleData} />
            </div>
          </div>
        </header>

        {/* ── Error Display ── */}
        {error && (
          <Alert variant="destructive" className="bg-red-900/30 border-red-500/30">
            <FiAlertCircle className="h-4 w-4" />
            <AlertTitle className="text-red-300">Error</AlertTitle>
            <AlertDescription className="text-red-400/80">{error}</AlertDescription>
          </Alert>
        )}

        {/* ── Main Grid Layout ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Left Column: Input + Daily Summary ── */}
          <div className="lg:col-span-1 space-y-6">
            {/* Food Input Card */}
            <Card className="bg-gray-800/50 border-gray-700/50 shadow-xl">
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-white flex items-center gap-2">
                  <FiPlus className="w-4 h-4 text-emerald-400" />
                  Log Your Meal
                </CardTitle>
                <CardDescription className="text-xs text-gray-400">
                  Describe what you ate and we will calculate the nutrition.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Meal Type Selector */}
                <Tabs value={selectedMealType} onValueChange={setSelectedMealType}>
                  <TabsList className="grid grid-cols-4 bg-gray-900/50 h-9">
                    <TabsTrigger value="breakfast" className="text-xs data-[state=active]:bg-amber-500/20 data-[state=active]:text-amber-400">
                      <FiSun className="w-3 h-3 mr-1" />Breakfast
                    </TabsTrigger>
                    <TabsTrigger value="lunch" className="text-xs data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-400">
                      <FiCoffee className="w-3 h-3 mr-1" />Lunch
                    </TabsTrigger>
                    <TabsTrigger value="dinner" className="text-xs data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">
                      <FiMoon className="w-3 h-3 mr-1" />Dinner
                    </TabsTrigger>
                    <TabsTrigger value="snack" className="text-xs data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-400">
                      <FiZap className="w-3 h-3 mr-1" />Snack
                    </TabsTrigger>
                  </TabsList>
                </Tabs>

                {/* Food Description Input */}
                <div className="space-y-2">
                  <Input placeholder="e.g., 2 eggs, toast with butter, orange juice" value={foodInput} onChange={(e) => setFoodInput(e.target.value)} className="bg-gray-900/50 border-gray-600/50 text-white placeholder:text-gray-500 focus:border-emerald-500/50 focus:ring-emerald-500/20" disabled={loading} onKeyDown={(e) => e.key === 'Enter' && !loading && handleTrack()} />
                </div>

                {/* Track Button */}
                <Button onClick={handleTrack} disabled={loading || !foodInput.trim()} className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-semibold shadow-lg shadow-emerald-500/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed">
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <FiLoader className="w-4 h-4 animate-spin" />
                      Analyzing...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <FiPlus className="w-4 h-4" />
                      Track Meal
                    </span>
                  )}
                </Button>

                {/* Loading Skeleton */}
                {loading && (
                  <div className="space-y-2 pt-2">
                    <Skeleton className="h-4 w-full bg-gray-700/50" />
                    <Skeleton className="h-4 w-3/4 bg-gray-700/50" />
                    <Skeleton className="h-4 w-1/2 bg-gray-700/50" />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Calorie Progress Circle */}
            <Card className="bg-gray-800/50 border-gray-700/50 shadow-xl">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-white flex items-center gap-2">
                  <HiOutlineFire className="w-4 h-4 text-orange-400" />
                  Daily Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center pb-4">
                <CircularProgress value={totals.calories} max={dailyGoal} />
                <div className="flex items-center gap-6 mt-4 text-center">
                  <div>
                    <p className="text-lg font-bold text-emerald-400">{remaining}</p>
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">Remaining</p>
                  </div>
                  <Separator orientation="vertical" className="h-8 bg-gray-700" />
                  <div>
                    <p className="text-lg font-bold text-white">{totals.calories}</p>
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">Consumed</p>
                  </div>
                  <Separator orientation="vertical" className="h-8 bg-gray-700" />
                  <div>
                    <p className="text-lg font-bold text-gray-400">{dailyGoal}</p>
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">Goal</p>
                  </div>
                </div>
                {isOverGoal && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-red-400 bg-red-500/10 px-3 py-1.5 rounded-lg">
                    <FiAlertCircle className="w-3.5 h-3.5" />
                    Over daily goal by {totals.calories - dailyGoal} kcal
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Alert Settings */}
            <Card className="bg-gray-800/50 border-gray-700/50 shadow-xl">
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-white flex items-center gap-2">
                  <FiAlertCircle className="w-4 h-4 text-yellow-400" />
                  Calorie Alert
                </CardTitle>
                <CardDescription className="text-xs text-gray-400">
                  Set a threshold to be notified when exceeded.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-300">Enable Alert</span>
                  <Switch checked={alertEnabled} onCheckedChange={setAlertEnabled} />
                </div>
                {alertEnabled && (
                  <div className="space-y-2 animate-in fade-in duration-200">
                    <label className="text-xs text-gray-400">Calorie Threshold</label>
                    <div className="flex items-center gap-2">
                      <Input type="number" value={thresholdInput} onChange={(e) => setThresholdInput(e.target.value)} className="bg-gray-900/50 border-gray-600/50 text-white h-8 text-sm" onKeyDown={(e) => e.key === 'Enter' && handleThresholdSave()} />
                      <Button variant="outline" size="sm" onClick={handleThresholdSave} className="h-8 border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white text-xs">
                        Set
                      </Button>
                    </div>
                    <p className="text-[10px] text-gray-500">
                      Alert when consumed exceeds {calorieThreshold} kcal. Currently at {totals.calories} kcal.
                    </p>
                    {totals.calories >= calorieThreshold ? (
                      <Badge className="bg-red-500/15 text-red-400 border-red-500/20 text-xs">
                        <FiAlertCircle className="w-3 h-3 mr-1" /> Threshold exceeded
                      </Badge>
                    ) : (
                      <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/20 text-xs">
                        <FiCheck className="w-3 h-3 mr-1" /> Within limit ({calorieThreshold - totals.calories} kcal remaining)
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Agent Info */}
            <Card className="bg-gray-800/50 border-gray-700/50">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <FiInfo className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">Powered By</span>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-white">Calorie Tracker Agent</p>
                    <p className="text-[10px] text-gray-500">Expert Nutritionist AI</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className={cn("w-2 h-2 rounded-full", activeAgentId === AGENT_ID ? "bg-yellow-400 animate-pulse" : "bg-emerald-400")} />
                    <span className="text-[10px] text-gray-500">{activeAgentId === AGENT_ID ? 'Processing' : 'Ready'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ── Right Column: Macros + Meal Log ── */}
          <div className="lg:col-span-2 space-y-6">
            {/* Macro Breakdown */}
            <div>
              <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <HiOutlineBeaker className="w-4 h-4" />
                Macro Breakdown
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <MacroCard label="Protein" value={totals.protein} max={macroGoals.protein} unit="g" color="bg-blue-500/15 text-blue-400" icon={<HiOutlineBolt className="w-4 h-4" />} />
                <MacroCard label="Carbs" value={totals.carbs} max={macroGoals.carbs} unit="g" color="bg-orange-500/15 text-orange-400" icon={<FiTrendingUp className="w-4 h-4" />} />
                <MacroCard label="Fat" value={totals.fat} max={macroGoals.fat} unit="g" color="bg-yellow-500/15 text-yellow-400" icon={<HiOutlineSparkles className="w-4 h-4" />} />
                <MacroCard label="Fiber" value={totals.fiber} max={macroGoals.fiber} unit="g" color="bg-green-500/15 text-green-400" icon={<FiHeart className="w-4 h-4" />} />
              </div>
            </div>

            <Separator className="bg-gray-700/50" />

            {/* Meal Log */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wider flex items-center gap-2">
                  <FiClock className="w-4 h-4" />
                  Meal Log
                  {displayMeals.length > 0 && (
                    <Badge variant="outline" className="border-gray-600 text-gray-400 text-[10px] ml-1">{displayMeals.length}</Badge>
                  )}
                </h2>
                {meals.length > 0 && !showSampleData && (
                  <Button variant="ghost" size="sm" onClick={() => setMeals([])} className="text-xs text-gray-500 hover:text-red-400 hover:bg-red-500/10 h-7 px-2">
                    <FiTrash2 className="w-3 h-3 mr-1" />
                    Clear All
                  </Button>
                )}
              </div>

              {displayMeals.length === 0 ? (
                <Card className="bg-gray-800/30 border-gray-700/30 border-dashed">
                  <CardContent className="py-12 flex flex-col items-center justify-center text-center">
                    <div className="p-4 rounded-full bg-gray-800/50 mb-4">
                      <FiActivity className="w-8 h-8 text-gray-600" />
                    </div>
                    <p className="text-gray-400 font-medium mb-1">No meals logged yet</p>
                    <p className="text-xs text-gray-500 max-w-sm">
                      Describe what you ate in the input above and click Track Meal to get a detailed nutritional breakdown.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <ScrollArea className="max-h-[calc(100vh-320px)]">
                  <div className="space-y-3 pr-2">
                    {displayMeals.map(meal => (
                      <MealCard key={meal.id} meal={meal} onRemove={showSampleData ? () => {} : handleRemoveMeal} />
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>

            {/* Daily Summary when meals exist */}
            {displayMeals.length > 0 && (
              <Card className="bg-gradient-to-r from-emerald-900/30 to-green-900/20 border-emerald-500/20 shadow-lg">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <HiOutlineSparkles className="w-4 h-4 text-emerald-400" />
                    <span className="text-sm font-semibold text-emerald-300">Daily Summary</span>
                  </div>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-3 text-center">
                    <div>
                      <p className="text-lg font-bold text-white">{displayMeals.length}</p>
                      <p className="text-[10px] text-gray-400">Meals</p>
                    </div>
                    <div>
                      <p className={cn("text-lg font-bold", isOverGoal ? "text-red-400" : "text-emerald-400")}>{totals.calories}</p>
                      <p className="text-[10px] text-gray-400">Calories</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-blue-400">{totals.protein}g</p>
                      <p className="text-[10px] text-gray-400">Protein</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-orange-400">{totals.carbs}g</p>
                      <p className="text-[10px] text-gray-400">Carbs</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-yellow-400">{totals.fat}g</p>
                      <p className="text-[10px] text-gray-400">Fat</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-green-400">{totals.fiber}g</p>
                      <p className="text-[10px] text-gray-400">Fiber</p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                      <span>Daily Progress</span>
                      <span>{Math.min(Math.round((totals.calories / dailyGoal) * 100), 100)}%</span>
                    </div>
                    <Progress value={Math.min((totals.calories / dailyGoal) * 100, 100)} className="h-2 bg-gray-700/50" />
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
