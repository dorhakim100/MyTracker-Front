import {
  lazy,
  memo,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { App as CapApp } from '@capacitor/app'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { RootState, store } from '../../../store/store'

import { TimesContainer } from '../../../components/TimesContainer/TimesContainer'
import { StatsCarousel } from '../../../components/StatsCarousel/StatsCarousel'

import { CaloriesProgress } from '../../../components/CaloriesProgress/CaloriesProgress'
import { ExtraMacrosProgress } from '../../../components/ExtraMacrosProgress/ExtraMacrosProgress'
import { MacrosDistribution } from '../../../components/MacrosDistribution/MacrosDistribution'
import { MacrosProgress } from '../../../components/MacrosProgress/MacrosProgress'
import {
  handleDiaryDayChange,
  loadMenus,
  // logout,
  // setRemembered,
  setSelectedDiaryDay,
} from '../../../store/actions/user.actions'
import { getDateFromISO, getPercentage } from '../../../services/util.service'
import {
  getExtraMacroEntries,
  getTrackedMacros,
} from '../../../services/macros/extra-macros.service'
import { effectiveTodayTargets } from '../../../services/day/day-goal.service'
import { CircularProgress, Typography } from '@mui/material'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import ReplayIcon from '@mui/icons-material/Replay'
import { CustomButton } from '../../../CustomMui/CustomButton/CustomButton'
import {
  setActiveRoute,
  setPrefs,
  setSlideDirection,
} from '../../../store/actions/system.actions'
import { showErrorMsg } from '../../../services/event-bus.service'
import {
  handleSessionDayChange,
  setSelectedSessionDay,
  setTodaySessionDay,
} from '../../../store/actions/workout.action'
import { useWindowDimentions } from '../../../hooks/useWindowDimentions'
import { CustomIcon } from '../../../CustomMui/CustomIcon/CustomIcon'
import { MealCard } from '../../../components/MealCard/MealCard'
import { getMeals } from '../../../assets/config/meals'
import { useCurrMealPeriod } from '../../../hooks/useCurrMealPeriod'
import { HealthStats } from '../../../components/HealthStats/HealthStats'
import { NativeOnly } from '../../../components/NativeOnly/NativeOnly'
import { HealthConnect } from '../../../components/HealthConnect/HealthConnect'
import { AllowPhoneHealth } from './AllowPhoneHealth/AllowPhoneHealth'
import { WorkoutsWeek } from './WorkoutsWeek/WorkoutsWeek'
import { healthService } from '../../../services/health/health.service'
import { setHealthData } from '../../../store/actions/health.actions'
import { PullToRefreshWrapper } from '../../../components/PullToRefreshWrapper/PullToRefreshWrapper'
import { useOnDayChange } from '../../../hooks/useOnDayChange.tsx'
import { ActivityMedal } from '../../../components/ActivityMedal/ActivityMedal.tsx'
import FitnessCenterRoundedIcon from '@mui/icons-material/FitnessCenterRounded'
import {
  CaloriesMedalIcon,
  StepsMedalIcon,
} from '../../../CustomMui/CustomIcon/medal-icons'
import { BurnedCaloriesGlyph } from '../../../CustomMui/CustomIcon/glyphs'
import { LiveStreak } from '../../../components/LiveStreak/LiveStreak.tsx'
import { streakTypes } from '../../../types/user/User'
import { allExercisesAreDone } from '../../../services/set/set-type'
import { ScrollHint } from '../../../components/ScrollHint/ScrollHint'

const WorkoutSession = lazy(() =>
  import('../../../components/WorkoutSession/WorkoutSession').then(
    (module) => ({
      default: module.WorkoutSession,
    }),
  ),
)

const DashboardNutrition = memo(function DashboardNutrition() {
  const { t } = useTranslation()
  const user = useSelector((state: RootState) => state.userModule.user)
  const traineeUser = useSelector(
    (state: RootState) => state.userModule.traineeUser,
  )
  const menu = useSelector((state: RootState) => state.userModule.menu)
  const userToCheck = traineeUser || user
  const { width } = useWindowDimentions()
  const currMealPeriod = useCurrMealPeriod()
  const showStatsCarousel = width < 1100
  const { shouldTrigger } = useOnDayChange()
  const calories = userToCheck?.loggedToday?.calories ?? 0
  const targets = useMemo(
    () => effectiveTodayTargets(userToCheck),
    [userToCheck],
  )

  const macros = useMemo(() => {
    const logs = userToCheck?.loggedToday?.logs ?? []
    let protein = 0
    let carbs = 0
    let fats = 0

    for (const log of logs) {
      protein += log.macros.protein
      carbs += log.macros.carbs
      fats += log.macros.fat
    }

    const proteinGoal = targets.protein
    const carbsGoal = targets.carbs
    const fatsGoal = targets.fat

    return {
      protein: {
        percentage: getPercentage(protein, proteinGoal),
        gram: proteinGoal,
        current: protein,
      },
      carbs: {
        percentage: getPercentage(carbs, carbsGoal),
        gram: carbsGoal,
        current: carbs,
      },
      fats: {
        percentage: getPercentage(fats, fatsGoal),
        gram: fatsGoal,
        current: fats,
      },
    }
  }, [userToCheck, shouldTrigger, targets])

  const statsCarouselItems = useMemo(() => {
    if (!userToCheck) return []

    const meals = getMeals(t)

    if (userToCheck.isFixedMenu) {
      const currLogs = menu?.menuLogs.filter(
        (log) => log.meal?.toLowerCase() === currMealPeriod.toLowerCase(),
      )
      const caloriesToSet =
        currLogs?.reduce((acc, log) => acc + log.macros.calories, 0) || 0

      const meal = meals.find((meal) => meal.period === currMealPeriod)

      if (!meal)
        return [
          <MacrosDistribution
            key='macros-distribution'
            protein={macros.protein.gram}
            carbs={macros.carbs.gram}
            fats={macros.fats.gram}
            currentProtein={macros.protein.current}
            currentCarbs={macros.carbs.current}
            currentFats={macros.fats.current}
            currentCalories={calories}
            goalCalories={targets.calories}
          />,
        ]
      return [
        <MealCard
          key='meal-card'
          meal={meal}
          caloriesToSet={caloriesToSet}
          showEmptyCardAddButton={false}
          isAddButton={false}
          logsToShow={[]}
          logsSource='menu'
          noEdit={true}
          className='card'
        />,
        <MacrosDistribution
          key='macros-distribution'
          protein={macros.protein.gram}
          carbs={macros.carbs.gram}
          fats={macros.fats.gram}
          currentProtein={macros.protein.current}
          currentCarbs={macros.carbs.current}
          currentFats={macros.fats.current}
          currentCalories={calories}
          goalCalories={targets.calories}
        />,
      ]
    }

    const extraMacros = getExtraMacroEntries(
      getTrackedMacros(userToCheck),
      userToCheck.loggedToday?.logs ?? [],
      targets,
    )

    return [
      <CaloriesProgress
        key='calories'
        percentageValue={calories / targets.calories}
        current={calories}
        goal={targets.calories}
        enableHistory
      />,
      <MacrosProgress
        key='macros-progress'
        protein={macros.protein}
        carbs={macros.carbs}
        fats={macros.fats}
      />,
      ...(extraMacros.length
        ? [
            <ExtraMacrosProgress
              key='extra-macros-progress'
              entries={extraMacros}
            />,
          ]
        : []),
      <MacrosDistribution
        key='macros-distribution'
        protein={macros.protein.gram}
        carbs={macros.carbs.gram}
        fats={macros.fats.gram}
        currentProtein={macros.protein.current}
        currentCarbs={macros.carbs.current}
        currentFats={macros.fats.current}
        currentCalories={calories}
        goalCalories={targets.calories}
      />,
    ]
  }, [userToCheck, calories, macros, targets, currMealPeriod, menu, t])

  const items = userToCheck?._id
    ? [
        ...statsCarouselItems,
        <WorkoutsWeek key={userToCheck._id} forUserId={userToCheck._id} />,
      ]
    : statsCarouselItems

  return showStatsCarousel ? (
    <StatsCarousel
      items={items}
      showSkeleton={!user}
      storageKey='dashboard'
      // deferInactiveSlides
    />
  ) : (
    <div className='dashboard-items-container'>
      {items.map((item) => item)}
    </div>
  )
})

const DashboardHealth = memo(() => {
  const steps = useSelector((state: RootState) => state.healthModule.steps)
  const burnedCalories = useSelector(
    (state: RootState) => state.healthModule.burnedCalories,
  )
  const distance = useSelector(
    (state: RootState) => state.healthModule.distance,
  )
  const flightsClimbed = useSelector(
    (state: RootState) => state.healthModule.flightsClimbed,
  )
  const googleHealthConnected = useSelector(
    (state: RootState) => state.healthModule.googleHealthConnected,
  )
  const isNative = useSelector(
    (state: RootState) => state.systemModule.isNative,
  )
  const { shouldTrigger } = useOnDayChange()
  const [phoneGranted, setPhoneGranted] = useState<boolean | null>(null)
  const phoneGrantedRef = useRef<boolean | null>(null)

  useEffect(() => {
    if (!isNative) return

    let cancelled = false

    async function load() {
      const granted = await healthService.getPhoneHealthPermission()
      if (cancelled) return

      const justGranted = granted && phoneGrantedRef.current !== true
      phoneGrantedRef.current = granted
      setPhoneGranted(granted)
      if (!justGranted) return

      const prefs = store.getState().systemModule.prefs
      if (prefs.usePhoneHealth === false) {
        setPrefs({ ...prefs, usePhoneHealth: true })
      }
      await setHealthData()
    }

    load()
    const listener = CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) load()
    })

    return () => {
      cancelled = true
      listener.then((handle) => handle.remove())
    }
  }, [isNative])

  useEffect(() => {
    if (shouldTrigger) {
      setHealthData()
    }
  }, [shouldTrigger])

  if (!isNative && !googleHealthConnected) {
    return <HealthConnect />
  }

  if (isNative && !googleHealthConnected && phoneGranted === false) {
    return (
      <AllowPhoneHealth
        onAllowed={() => {
          phoneGrantedRef.current = true
          setPhoneGranted(true)
        }}
      />
    )
  }

  if (isNative && !googleHealthConnected && phoneGranted !== true) {
    return null
  }

  if (!isNative) {
    return (
      <HealthStats
        steps={steps || 0}
        burnedCalories={burnedCalories || 0}
        distance={distance || 0}
        flightsClimbed={flightsClimbed || 0}
      />
    )
  }

  return (
    <NativeOnly>
      <HealthStats
        steps={steps || 0}
        burnedCalories={burnedCalories || 0}
        distance={distance || 0}
        flightsClimbed={flightsClimbed || 0}
      />
    </NativeOnly>
  )
})

function SessionSpinner() {
  const { t } = useTranslation()
  const prefs = useSelector((state: RootState) => state.systemModule.prefs)

  return (
    <div
      className={`session-retry-container loading subtle-bg ${
        prefs.isDarkMode ? 'dark-mode' : ''
      }`}
    >
      <CircularProgress
        size={28}
        className={prefs.favoriteColor}
        aria-label={t('common.loading')}
      />
    </div>
  )
}

export function Dashboard() {
  const { t } = useTranslation()

  const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const user = useSelector((state: RootState) => state.userModule.user)
  const traineeUser = useSelector(
    (state: RootState) => state.userModule.traineeUser,
  )
  const sessionDay = useSelector(
    (state: RootState) => state.workoutModule.sessionDay,
  )

  const allExercisesDone = allExercisesAreDone(
    sessionDay?.instructions?.exercises || [],
  )
  const [seenDone, setSeenDone] = useState(allExercisesDone)
  const [justChangedIcon, setJustChangedIcon] = useState(false)

  if (seenDone !== allExercisesDone) {
    setSeenDone(allExercisesDone)
    setJustChangedIcon(true)
  }

  const todaySessionDay = useSelector(
    (state: RootState) => state.workoutModule.todaySessionDay,
  )
  const timer = useSelector((state: RootState) => state.workoutModule.timer)
  const isDashboard = useSelector(
    (state: RootState) => state.systemModule.isDashboard,
  )
  const { shouldTrigger } = useOnDayChange()
  const [userToCheck, setUserToCheck] = useState(traineeUser || user)
  const [isSessionLoading, setIsSessionLoading] = useState(
    Boolean(traineeUser || user),
  )
  const [hasSessionError, setHasSessionError] = useState(false)
  const [shouldLoadAgainSession, setShouldLoadAgainSession] = useState(false)

  useEffect(() => {
    if (!userToCheck?._id) return
    updateSessionDay()
  }, [userToCheck?._id, shouldTrigger])

  useEffect(() => {
    if (!userToCheck?.loggedToday) return
    setSelectedDiaryDay(userToCheck.loggedToday)
  }, [userToCheck?.loggedToday, shouldTrigger])

  useEffect(() => {
    setUserToCheck(traineeUser || user)
  }, [user, traineeUser])

  useEffect(() => {
    if (!userToCheck?._id) return
    checkDiaryDayChange()
  }, [userToCheck?._id, userToCheck?.loggedToday?.date, shouldTrigger])

  useEffect(() => {
    if (!userToCheck?.isFixedMenu || !userToCheck._id) return

    try {
      loadMenus(userToCheck._id)
    } catch {
      showErrorMsg(t('messages.error.getMenus'))
    }
  }, [userToCheck?._id, userToCheck?.isFixedMenu])

  useEffect(() => {
    if (!todaySessionDay) return

    setSelectedSessionDay(todaySessionDay)
  }, [userToCheck, todaySessionDay, shouldTrigger])

  useEffect(() => {
    const isIncompleteSession = Boolean(
      sessionDay && sessionDay.workout && !sessionDay.instructions,
    )
    if (!(hasSessionError || isIncompleteSession)) return
    setShouldLoadAgainSession(true)
  }, [hasSessionError, sessionDay])

  async function checkDiaryDayChange() {
    if (!userToCheck) return
    const dateToCheck = getDateFromISO(new Date().toISOString())
    await handleDiaryDayChange(dateToCheck, userToCheck)
  }

  async function updateSessionDay() {
    try {
      if (!userToCheck) {
        setIsSessionLoading(false)
        return
      }
      setIsSessionLoading(true)
      const day = await handleSessionDayChange(
        getDateFromISO(new Date().toISOString()),
        userToCheck,
      )

      setTodaySessionDay(day)
      setHasSessionError(false)
    } catch (err) {
      console.log(err)
      setHasSessionError(true)
      showErrorMsg(t('messages.error.getSessionDay'))
      // await logout(false)
      // setRemembered()
    } finally {
      setIsSessionLoading(false)
    }
  }

  async function handleRefreshHealthData() {
    try {
      await setHealthData()
      if (shouldLoadAgainSession) {
        setShouldLoadAgainSession(false)
        await updateSessionDay()
      }
    } catch {
      showErrorMsg(t('messages.error.refreshHealthData'))
    }
  }

  const renderNoSession = () => {
    if (isSessionLoading || hasSessionError) return
    if (!todaySessionDay?.workout)
      return (
        <div
          className={`no-session-panel subtle-bg ${
            prefs.isDarkMode ? 'dark-mode' : ''
          } ${isDashboard ? 'dashboard' : ''}`}
          role='status'
        >
          <CustomIcon name='workout' size='xl' variant='medium' />
          <Typography variant='h6' className='bold-header'>
            {t('dashboard.noWorkoutToday')}
          </Typography>
          <Typography variant='body2' className='no-session-hint'>
            {t('dashboard.noWorkoutTodayHint')}
          </Typography>
          {/* <div
            className={`animation-container ${isDashboard ? 'dashboard' : ''}`}
          >
            <Lottie
              animationData={workoutAnimation}
              loop={true}
            />
          </div> */}
          {!isDashboard && (
            <CustomButton
              text={t('dashboard.chooseWorkout')}
              icon={<PlayArrowIcon />}
              onClick={() => {
                setSlideDirection(1)
                setActiveRoute('/lift-mate/workouts')
              }}
              isIconReverse={prefs.lang === 'he'}
              fullWidth={true}
            />
          )}
        </div>
      )
  }

  const renderSession = () => {
    const hasUsableSession = Boolean(
      sessionDay && sessionDay?.workout && sessionDay.instructions,
    )
    const isIncompleteSession = Boolean(
      sessionDay && sessionDay?.workout && !sessionDay.instructions,
    )
    const showRetry = hasSessionError || isIncompleteSession

    if (hasUsableSession && sessionDay) {
      return (
        <div className='dashboard-session-container'>
          <div className='header-container'>
            <div
              className={`icon-container ${
                justChangedIcon && !allExercisesDone ? 'just-done' : ''
              }`}
              onAnimationEnd={(event) => {
                if (event.currentTarget !== event.target) return
                setJustChangedIcon(false)
              }}
            >
              {allExercisesDone ? (
                <ActivityMedal
                  yellow={prefs.favoriteColor === 'yellow'}
                  icon={<FitnessCenterRoundedIcon />}
                  className='workout-medal'
                />
              ) : (
                <CustomIcon name='workout' size='m' variant='medium' />
              )}
            </div>

            <Typography
              variant='h5'
              className='bold-header dashboard-session-title'
            >
              {t('dashboard.workoutSession')}
            </Typography>
          </div>
          <Suspense fallback={<SessionSpinner />}>
            <WorkoutSession
              sessionDay={sessionDay}
              updateSessionDay={updateSessionDay}
            />
          </Suspense>
        </div>
      )
    }

    if (isSessionLoading && !showRetry) {
      return (
        <div className='dashboard-session-container'>
          <SessionSpinner />
        </div>
      )
    }

    if (!showRetry) return

    return (
      <div className='dashboard-session-container'>
        <div
          className={`session-retry-container subtle-bg ${
            prefs.isDarkMode ? 'dark-mode' : ''
          } ${prefs.favoriteColor}`}
          role='status'
          aria-live='polite'
        >
          <div className='session-retry-indicator' aria-hidden='true'>
            <ReplayIcon />
          </div>
          <Typography variant='body1' className='session-retry-message'>
            {t('dashboard.sessionLoadFailed')}
          </Typography>
          <CustomButton
            text={t('common.tryAgain')}
            icon={
              isSessionLoading ? (
                <CircularProgress size={20} color='inherit' />
              ) : (
                <ReplayIcon />
              )
            }
            onClick={updateSessionDay}
            disabled={isSessionLoading}
            isIconReverse={prefs.lang === 'he'}
          />
        </div>
      </div>
    )
  }

  const renderStreaks = () => {
    if (!userToCheck?.streaks) return

    const streaks = Object.values(userToCheck?.streaks)
    const streaksToShow = streaks.filter((streak) => streak.count > 0)

    if (
      streaksToShow.length === 1 &&
      streaksToShow[0].type === streakTypes.consumed
    )
      return
    if (streaksToShow.length === 0) return
    const isOnlyOneStreak = streaksToShow.length === 1
    const date = new Date()
    const icons = {
      [streakTypes.steps]: <StepsMedalIcon sx={{ color: 'var(--accent)' }} />,
      [streakTypes.consumed]: (
        <CaloriesMedalIcon sx={{ color: 'var(--accent)' }} />
      ),
      [streakTypes.burned]: (
        <BurnedCaloriesGlyph sx={{ color: 'var(--accent)' }} />
      ),
    }
    return (
      <div className={`streaks-container ${isOnlyOneStreak ? 'only-one' : ''}`}>
        {streaksToShow.map((streak) => {
          const key = streak.type
          const icon = icons[key as keyof typeof icons]
          return (
            <LiveStreak
              key={`${streak.type}-${date.toISOString()}`}
              count={streak.count}
              icon={icon}
              size='large'
            />
          )
        })}
      </div>
    )
  }

  return (
    <PullToRefreshWrapper
      onRefresh={handleRefreshHealthData}
      className={`dashboard-container ${isDashboard ? 'page-container' : ''}`}
      //  className={`page-container dashboard-container ${
      //     timer ? 'has-timer' : ''
      //   } ${isDashboard ? 'dashboard' : ''}`}
    >
      <div
        className={`page ${timer ? 'has-timer' : ''} ${
          isDashboard ? 'dashboard' : ''
        }`}
      >
        {!isDashboard && (
          <TimesContainer
            className={`${prefs.isDarkMode ? 'dark-mode' : ''} ${
              prefs.favoriteColor
            }`}
          />
        )}
        {isDashboard && (
          <Typography variant='h4' className='bold-header'>
            {t('dashboard.title')}
          </Typography>
        )}
        <DashboardNutrition />
        <DashboardHealth />
        {renderStreaks()}
        {renderNoSession()}
        {renderSession()}
      </div>
      <ScrollHint position='top' justify='start' variant='strong' />
      <ScrollHint position='bottom' justify='end' variant='strong' />
    </PullToRefreshWrapper>
  )
}
