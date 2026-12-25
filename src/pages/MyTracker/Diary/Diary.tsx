import { useMemo, useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { MealCard } from '../../../components/MealCard/MealCard'
import { useSelector } from 'react-redux'
import { RootState } from '../../../store/store'

import { getMacrosAmountFromDay } from '../../../services/macros/macros.service'

import { DayController } from '../../../components/DayController/DayController'
import { dayService } from '../../../services/day/day.service'
import { showErrorMsg } from '../../../services/event-bus.service'
import { SlideAnimation } from '../../../components/SlideAnimation/SlideAnimation'
import { setSelectedDiaryDay } from '../../../store/actions/user.actions'
import { CustomIcon } from '../../../CustomMui/CustomIcon/CustomIcon'
import { getMeals } from '../../../assets/config/meals'

import { getDateFromISO } from '../../../services/util.service'
import { DAY_IN_MS } from '../../../assets/config/times'
import { useOnDayChange } from '../../../hooks/useOnDayChange.tsx'
import { GoalBanner } from '../../../components/GoalBanner/GoalBanner.tsx'
import { FillProgress } from '../../../CustomMui/FillProgress/FillProgress'
import { useUnitPrefs } from '../../../hooks/useUnitPrefs'
import { displayFood } from '../../../services/units/units.service'
import { ITEM_CATEGORY_ART } from '../../../assets/config/item-categories'
import { SlideDialog } from '../../../components/SlideDialog/SlideDialog'
import { HealthActivity } from '../../../components/HealthActivity/HealthActivity'
import { ScrollHint } from '../../../components/ScrollHint/ScrollHint'

export function Diary() {
  const { t } = useTranslation()
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const user = useSelector((state: RootState) => state.userModule.user)
  const selectedDayDiary = useSelector(
    (state: RootState) => state.userModule.selectedDay,
  )
  const timer = useSelector((state: RootState) => state.workoutModule.timer)

  const { shouldTrigger } = useOnDayChange()
  const [selectedDay, setSelectedDay] = useState(new Date())
  const [diaryFilter, setDiaryFilter] = useState({
    userId: user?._id,
    date: selectedDay.toISOString(),
  })
  const [fakeLoading, setFakeLoading] = useState(true)
  const [openHistory, setOpenHistory] = useState(false)

  const location = useLocation()

  const [direction, setDirection] = useState(1)
  const isToday = useMemo(() => {
    const isToday =
      selectedDayDiary?.date === getDateFromISO(new Date().toISOString())

    return isToday
  }, [selectedDayDiary?.date])

  const meals = getMeals(t)

  const totalBreakfastCalories = useMemo(() => {
    return getTotalCalories('breakfast')
  }, [selectedDayDiary])
  const totalLunchCalories = useMemo(() => {
    return getTotalCalories('lunch')
  }, [selectedDayDiary])
  const totalDinnerCalories = useMemo(() => {
    return getTotalCalories('dinner')
  }, [selectedDayDiary])
  const totalSnacksCalories = useMemo(() => {
    return getTotalCalories('snacks')
  }, [selectedDayDiary])

  const totalCalories = useMemo(() => {
    return (
      totalBreakfastCalories +
      totalLunchCalories +
      totalDinnerCalories +
      totalSnacksCalories
    )
  }, [
    totalBreakfastCalories,
    totalLunchCalories,
    totalDinnerCalories,
    totalSnacksCalories,
  ])

  const todayGoal = useMemo(() => {
    if (!user || !user.loggedToday) return null
    if (user.loggedToday.dayGoal) return user.loggedToday.dayGoal
    if (!user.currGoal) return null

    return user.currGoal.macros
  }, [user])

  useEffect(() => {
    let ignore = false
    const handleGetDiary = async () => {
      try {
        const diary = await dayService.query(diaryFilter)

        if (ignore) return
        setSelectedDiaryDay(diary)
      } catch (error) {
        if (ignore) return
        console.log(error)
        showErrorMsg(t('messages.error.getDiary'))
      }
    }
    if (!user || !selectedDayDiary) return

    handleGetDiary()
    return () => {
      ignore = true
    }
  }, [selectedDay, user?._id, diaryFilter])

  useEffect(() => {
    const loggedToday = user?.loggedToday
    setSelectedDiaryDay(loggedToday || null)
  }, [location.pathname])

  useEffect(() => {
    if (!shouldTrigger || !user?._id) return
    setSelectedDay(new Date())
    setDiaryFilter({
      userId: user?._id,
      date: new Date().toISOString(),
    })
  }, [shouldTrigger, user?._id])
  useEffect(() => {
    setTimeout(() => {
      setFakeLoading(false)
    }, 1000)
  }, [])
  function getTotalCalories(meal: string) {
    return selectedDayDiary?.logs?.length
      ? selectedDayDiary.logs
          .filter((log) => log.meal.toLocaleLowerCase() === meal)
          .reduce((acc, log) => acc + log.macros.calories, 0)
      : 0
  }

  const getMealCalories = (meal: string) => {
    let caloriesToSet
    switch (meal) {
      case 'breakfast':
        caloriesToSet = totalBreakfastCalories
        break
      case 'lunch':
        caloriesToSet = totalLunchCalories
        break
      case 'dinner':
        caloriesToSet = totalDinnerCalories
        break
      case 'snacks':
        caloriesToSet = totalSnacksCalories
        break
      default:
        caloriesToSet = 0
        break
    }
    return caloriesToSet
  }

  const onDayChange = (diff: number) => {
    const newDate = new Date(selectedDay.getTime() + diff * DAY_IN_MS)
    setDirection(diff)
    setSelectedDay(newDate)
    setDiaryFilter({
      userId: user?._id,
      date: newDate?.toISOString(),
    })
  }

  const onDateChange = (date: string) => {
    setSelectedDay(new Date(date))
    setDiaryFilter({
      userId: user?._id,
      date: date,
    })
  }

  if (user && selectedDayDiary) {
    const macroBanners = [
      {
        current: totalCalories,
        goal: todayGoal?.calories || 0,
        macro: 'calories',
        color: prefs.favoriteColor,
      },
      {
        current: +getMacrosAmountFromDay(selectedDayDiary, 'protein'),
        goal: todayGoal?.protein || 0,
        macro: 'proteins',
        color: 'protein',
      },
      {
        current: +getMacrosAmountFromDay(selectedDayDiary, 'carbs'),
        goal: todayGoal?.carbs || 0,
        macro: 'carbs',
        color: 'carbs',
      },
      {
        current: +getMacrosAmountFromDay(selectedDayDiary, 'fat'),
        goal: todayGoal?.fat || 0,
        macro: 'fats',
        color: 'fats',
      },
      // {
      //   current: +getMacrosAmountFromDay(selectedDayDiary, 'fat'),
      //   goal: todayGoal?.fat || 0,
      //   macro: 'fibers',
      //   color: 'fibers',
      // },
      // {
      //   current: +getMacrosAmountFromDay(selectedDayDiary, 'fat'),
      //   goal: todayGoal?.fat || 0,
      //   macro: 'sugars',
      //   color: 'sugars',
      // },
    ]

    return (
      <div
        className={`diary page-container ${
          prefs.isDarkMode ? 'dark-mode' : ''
        } ${timer ? 'has-timer' : ''}`}
      >
        {/* <ScrollHint position='top' justify='start' variant='strong' /> */}
        <ScrollHint position='bottom' justify='end' variant='strong' />
        <DayController
          selectedDay={selectedDay}
          selectedDayDate={selectedDayDiary.date}
          isToday={isToday}
          onDayChange={onDayChange}
          onDateChange={onDateChange}
          datePickerVariant='flat'
          datePickerSize='small'
        />
        <div className='macros-container'>
          {macroBanners.map((banner) => (
            <MacrosProgress
              key={banner.macro}
              current={banner.current}
              goal={banner.goal}
              macro={banner.macro}
              loading={fakeLoading}
              color={banner.color}
              onCaloriesClick={() => setOpenHistory(true)}
            />
          ))}
        </div>

        <SlideAnimation
          motionKey={selectedDayDiary?._id || ''}
          direction={direction}
          duration={0.25}
        >
          <div
            className={`meals-container ${prefs.isDarkMode ? 'dark-mode' : ''}`}
          >
            {meals.map((meal) => {
              const currMeal = meal.period
              const caloriesToSet = getMealCalories(currMeal)
              const hasItems =
                selectedDayDiary?.logs?.filter(
                  (log) => log.meal.toLocaleLowerCase() === currMeal,
                ) || []

              return (
                <MealCard
                  key={meal.label}
                  meal={meal}
                  caloriesToSet={caloriesToSet}
                  showEmptyCardAddButton={hasItems.length > 0}
                  isAddButton={true}
                />
              )
            })}
          </div>
        </SlideAnimation>
        <SlideDialog
          open={openHistory}
          onClose={() => setOpenHistory(false)}
          type='full'
          title={t('macros.calories')}
          component={<HealthActivity source='intake' />}
        />
      </div>
    )
  }
}

const CATEGORY_MACRO_IMG: Record<string, string> = {
  proteins: ITEM_CATEGORY_ART.proteins.still,
  carbs: ITEM_CATEGORY_ART.carbs.still,
  fats: ITEM_CATEGORY_ART.fatsOils.still,
  sugars: ITEM_CATEGORY_ART.sweets.still,
}

function MacroIcon({ macro }: { macro: string }) {
  const size = 'xs'
  const src = CATEGORY_MACRO_IMG[macro] || `/macros/${macro}.svg`
  return (
    <CustomIcon
      icon={<img src={src} alt={macro} />}
      size={size as 'xs' | 's' | 'm' | 'l' | 'xl'}
      variant='flat'
    />
  )
}

function MacrosProgress({
  current,
  goal,
  macro,
  loading,
  color,
  onCaloriesClick,
}: {
  current: number
  goal: number
  macro: string
  loading: boolean
  color: string
  onCaloriesClick: () => void
}) {
  const { foodUnit } = useUnitPrefs()
  const isCalories = macro === 'calories'
  const shownCurrent = isCalories ? current : displayFood(current, foodUnit)
  const shownGoal = isCalories ? goal : displayFood(goal, foodUnit)
  const unit = isCalories ? 'kcal' : foodUnit

  return (
    <FillProgress
      value={(current / goal) * 100}
      color={color}
      position='bottom'
      className={`macros-progress-container ${macro}`}
      display={!loading}
    >
      <GoalBanner
        current={shownCurrent}
        goal={shownGoal || 0}
        animateCurrent={true}
        icon={<MacroIcon macro={macro} />}
        loading={loading}
        iconPlacement='left'
        loadingColor={color}
        onClick={
          isCalories
            ? () => {
                onCaloriesClick()
              }
            : undefined
        }
        afterValue={unit}
      />
    </FillProgress>
  )
}
