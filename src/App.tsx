import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import { usePwaDetect } from './hooks/usePwaDetect.tsx'

import { routes } from './assets/routes/routes'

import { smoothScroll } from './services/util.service'

import { Prefs } from './components/Prefs/Prefs'
import { UserMsg } from './components/UserMsg/UserMsg'

import { FixedBottomNavigation } from './CustomMui/BottomNavigation/FixedBottomNavigation.tsx'
import { SlideAnimation } from './components/SlideAnimation/SlideAnimation.tsx'

import { RootState, store } from './store/store.ts'

import { setRemembered } from './store/actions/user.actions.ts'
import { setFavoriteItems } from './store/actions/item.actions.ts'
import {
  loadPrefs,
  setIsNative,
  setIsDashboard,
  setIsLocalNotificationsPermitted,
  setActiveRoute,
  setPrefs,
} from './store/actions/system.actions.ts'
import { SignIn } from './CustomMui/SignIn/SignIn.tsx'
import { searchService } from './services/search/search-service.ts'
import { FirstGoalEdit } from './components/FirstGoalEdit/FirstGoalEdit.tsx'
import { ScreenLoader } from './components/ScreenLoader/ScreenLoader.tsx'
import { getDefaultsPrefs } from './services/system/system.service.ts'
import { PwaInstall } from './pages/PwaInstall/PwaInstall.tsx'
import { InstallBanner } from './components/InstallBanner/InstallBanner.tsx'
import { TraineeUserCard } from './components/TraineeUserCard/TraineeUserCard.tsx'
// import { AppHeader } from './components/AppHeader/AppHeader.tsx'
import { Timer } from './components/Timer/Timer.tsx'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { TrainerDashboard } from './pages/TrainerDashboard/TrainerDashboard.tsx'
import { StatusBar, Style } from '@capacitor/status-bar'

import { LocalNotifications } from '@capacitor/local-notifications'

import './App.css'
import { healthService } from './services/health/health.service.ts'
import {
  setHealthData,
  setPermitted,
  // loadGoogleHealthConnection,
} from './store/actions/health.actions.ts'
import {
  syncStepsWidget,
  reloadStepsWidgetTimelines,
} from './services/widget/steps-widget.service.ts'
import { showErrorMsg } from './services/event-bus.service.ts'

const isProd = import.meta.env.PROD

const colors = [
  'primary',
  'blue',
  'red',
  'yellow',
  'green',
  'orange',
  'deepPurple',
  'purple',
  'pink',
]

const fontClasses = ['font-rubik', 'font-heebo', 'font-assistant'] as const

function App() {
  const { i18n } = useTranslation()
  const { promptInstall, platform, isInstallable, isPwaInstalled } =
    usePwaDetect()
  const [prefsReady, setPrefsReady] = useState(false)
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const installChoice = useRef<'pending' | 'guide' | 'app'>('pending')

  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )

  const isNative = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isNative
  )

  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user
  )

  const traineeUser = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.traineeUser
  )

  const timer = useSelector(
    (stateSelector: RootState) => stateSelector.workoutModule.timer
  )

  const slideDirection = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.slideDirection
  )

  const isFirstLoading = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isFirstLoading
  )

  const isDashboard = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isDashboard
  )

  const activeRoute = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.activeRoute
  )

  const healthPermited = useSelector(
    (stateSelector: RootState) => stateSelector.healthModule.permitted
  )

  const googleHealthConnected = useSelector(
    (stateSelector: RootState) =>
      stateSelector.healthModule.googleHealthConnected
  )

  const healthProvider = prefs.healthProvider

  const steps = useSelector(
    (stateSelector: RootState) => stateSelector.healthModule.steps
  )

  const loggedCalories = useSelector(
    (stateSelector: RootState) =>
      stateSelector.userModule.user?.loggedToday?.calories
  )

  const burnedCalories = useSelector(
    (stateSelector: RootState) => stateSelector.healthModule.burnedCalories
  )

  const distance = useSelector(
    (stateSelector: RootState) => stateSelector.healthModule.distance
  )

  const flightsClimbed = useSelector(
    (stateSelector: RootState) => stateSelector.healthModule.flightsClimbed
  )

  const loggedTodayLogs = useSelector(
    (stateSelector: RootState) =>
      stateSelector.userModule.user?.loggedToday?.logs
  )

  const filteredRoutes = useMemo(() => {
    if (user) {
      return routes.filter((route) => route.path !== '/signin')
    }

    return routes
  }, [user?._id])

  // const location = useLocation()

  useEffect(() => {
    document.documentElement.lang = i18n.language
    document.documentElement.dir = i18n.language === 'he' ? 'rtl' : 'ltr'
  }, [i18n.language])

  useEffect(() => {
    if (window.location.pathname === '/item-playground') {
      setActiveRoute('/item-playground')
    }
  }, [])

  useEffect(() => {
    const defaultPrefs = getDefaultsPrefs()
    if (prefs.isDarkMode) {
      document.body.classList.add('dark-mode')
    } else {
      document.body.classList.remove('dark-mode')
    }
    document.body.classList.remove(...colors)

    document.body.classList.add(
      prefs.favoriteColor || defaultPrefs.favoriteColor
    )

    document.body.classList.remove(...fontClasses)
    document.body.classList.add(prefs.font || defaultPrefs.font)

    if (isDashboard) {
      document.body.classList.add('dashboard')
    } else {
      document.body.classList.remove('dashboard')
    }
  }, [prefs, isDashboard])

  useEffect(() => {
    if (prefs.colorMode !== 'system') return

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const current = store.getState().systemModule.prefs
      if (current.colorMode !== 'system') return
      const nextDark = media.matches
      if (current.isDarkMode === nextDark) return
      setPrefs({ ...current, colorMode: 'system', isDarkMode: nextDark })
    }

    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [prefs.colorMode])

  useEffect(() => {
    const native = Capacitor.isNativePlatform()
    setIsNative(native)
    if (native) {
      document.querySelector('body')?.classList.add('native')
    }
  }, [])

  useEffect(() => {
    if (platform !== 'desktop') {
      setIsDashboard(false)
      return
    }
    if (user && user.isTrainer && platform === 'desktop') {
      setIsDashboard(true)
    } else {
      setIsDashboard(false)
    }
  }, [user, platform])

  useEffect(() => {
    const themeColorMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    )
    if (themeColorMeta) {
      const canvas = getComputedStyle(document.body).backgroundColor
      if (canvas && canvas !== 'transparent' && canvas !== 'rgba(0, 0, 0, 0)') {
        themeColorMeta.content = canvas
      } else if (prefs.isDarkMode) {
        const darkColors: Record<string, string> = {
          primary: '#0b1415',
          blue: '#0b0f17',
          yellow: '#12120b',
          red: '#120a0b',
          orange: '#120e0a',
          green: '#09100d',
          deepPurple: '#0c0a12',
          purple: '#0f0a10',
          pink: '#120a0e',
        }
        themeColorMeta.content = darkColors[prefs.favoriteColor] || '#0b1415'
      }
    }
  }, [prefs.isDarkMode, prefs.favoriteColor])

  useEffect(() => {
    smoothScroll()

    const manifest = document.querySelector<HTMLLinkElement>('#pwa-manifest')
    if (manifest) {
      let desiredHref = '/manifest.json'
      switch (location.pathname) {
        case '/diary':
          desiredHref = '/manifest-diary.json'
          break
        case '/progress':
          desiredHref = '/manifest-progress.json'
          break
        case '/signin':
          desiredHref = '/manifest-signin.json'
          break
        case '/user':
          desiredHref = '/manifest-user.json'
          break
        default:
          desiredHref = '/manifest.json'
          break
      }
      if (!manifest.href.endsWith(desiredHref)) {
        manifest.href = desiredHref
      }
    }
  }, [location.pathname])

  useEffect(() => {
    const boot = async () => {
      await loadPrefs()
      const loaded = store.getState().systemModule.prefs
      if (loaded.isDarkMode) document.body.classList.add('dark-mode')
      else document.body.classList.remove('dark-mode')
      setPrefsReady(true)
      try {
        await setRemembered()
      } catch (err) {
        console.log('err', err)
      }
    }
    boot()
  }, [])

  useEffect(() => {
    const loadFavoriteItems = async () => {
      const favoriteIDs = user?.favoriteItems
      if (!favoriteIDs || !favoriteIDs.length) return

      // Get cached results immediately and set them
      const cachedItems = await searchService.searchFavoriteItems(
        favoriteIDs || [],
        // Callback when background fetch completes
        (completeItems) => {
          setFavoriteItems(completeItems)
        }
      )

      // Set cached items immediately (user can see them right away)
      setFavoriteItems(cachedItems)
    }
    loadFavoriteItems()
  }, [user?._id, user?.favoriteItems])

  useEffect(() => {
    const handleStatusBar = async () => {
      // Make the content flow under the status bar (standard for Capacitor)
      await StatusBar.setOverlaysWebView({ overlay: true })

      // Set the icons to light or dark depending on your theme
      await StatusBar.setStyle({
        style: prefs.isDarkMode ? Style.Dark : Style.Light,
      })
    }
    if (isNative) {
      handleStatusBar()
    }
  }, [isNative, prefs.isDarkMode])

  useEffect(() => {
    if (!isNative) return
    const handleHealthPermissions = async () => {
      const permissions = await healthService.requestReadAuthorization(
        user?._id
      )
      if (permissions.status === 'ok') {
        setPermitted(true)
      } else {
        setPermitted(false)
      }
    }

    const handleLocalNotificationsPermissions = async () => {
      const permission = await LocalNotifications.requestPermissions()
      if (permission.display === 'granted') {
        setIsLocalNotificationsPermitted(true)
      } else {
        setIsLocalNotificationsPermitted(false)
      }
    }

    const handlePermissions = async () => {
      await handleHealthPermissions()
      await handleLocalNotificationsPermissions()
    }
    handlePermissions()
  }, [isNative, user?._id, healthProvider])

  useEffect(() => {
    if (
      !healthService.isGoogleHealthPlatform() ||
      !user ||
      !user?._id ||
      googleHealthConnected
    ) {
      return
    }
    if (activeRoute === '/dashboard') {
      return
    }
    // const userId = user?._id
    // const loadWebHealth = async () => {
    //   try {
    //     const connected = await loadGoogleHealthConnection(userId)
    //     if (connected) {
    //       await setHealthData()
    //     }
    //   } catch (err) {
    //     showErrorMsg(err instanceof Error ? err.message : String(err))
    //   }
    // }

    // loadWebHealth()
  }, [isNative, user?._id, googleHealthConnected, healthProvider, activeRoute])

  useEffect(() => {
    if (!isNative || Capacitor.getPlatform() !== 'ios') {
      return
    }

    const listener = CapApp.addListener('appUrlOpen', ({ url }) => {
      try {
        const parsed = new URL(url)
        if (
          parsed.hostname === 'dashboard' ||
          parsed.pathname === '/dashboard'
        ) {
          setActiveRoute('/')
        }
      } catch {
        // Ignore malformed widget deep links.
      }
    })

    return () => {
      listener.then((handle) => handle.remove())
    }
  }, [isNative])

  useEffect(() => {
    handleHealthData()
  }, [healthPermited, activeRoute, healthProvider])

  useEffect(() => {
    if (!isNative || Capacitor.getPlatform() !== 'ios' || !user?._id) {
      return
    }

    syncStepsWidget()
  }, [
    isNative,
    user?._id,
    steps,
    loggedCalories,
    burnedCalories,
    distance,
    flightsClimbed,
    loggedTodayLogs,
    prefs.favoriteColor,
    prefs.isDarkMode,
    prefs.lang,
    user?.details?.dailyStepsGoal,
    user?.currGoal?.dailyCalories,
    user?.currGoal?.macros?.protein,
    user?.currGoal?.macros?.carbs,
    user?.currGoal?.macros?.fat,
    user?.currGoal?.macros?.fiber,
    user?.currGoal?.macros?.sugar,
    user?.isTrackFiber,
    user?.isTrackSugar,
  ])

  useEffect(() => {
    if (!isNative || Capacitor.getPlatform() !== 'ios' || !user?._id) {
      return
    }

    const listener = CapApp.addListener(
      'appStateChange',
      async ({ isActive }) => {
        if (isActive) {
          try {
            await setHealthData()
            await syncStepsWidget()
          } catch (err) {
            showErrorMsg(err instanceof Error ? err.message : String(err))
          }
          return
        }

        // Lock / home while app stays in memory — widget refetches via HTTPS on its own.
        await reloadStepsWidgetTimelines()
      }
    )

    return () => {
      listener.then((handle) => handle.remove())
    }
  }, [isNative, user?._id, healthProvider])

  useEffect(() => {
    if (!isNative || Capacitor.getPlatform() !== 'ios' || !user?._id) {
      return
    }

    const onResume = () => {
      if (document.visibilityState === 'visible') {
        syncStepsWidget()
      }
    }

    document.addEventListener('visibilitychange', onResume)
    return () => document.removeEventListener('visibilitychange', onResume)
  }, [isNative, user?._id, prefs.favoriteColor, prefs.isDarkMode, prefs.lang])

  async function handleHealthData() {
    try {
      await setHealthData()
    } catch (err) {
      showErrorMsg(err instanceof Error ? err.message : String(err))
    }
  }

  const _getActiveRouteComponent = () => {
    const activeRouteComponent = filteredRoutes.find(
      (route) => route.path === activeRoute
    )
    return activeRouteComponent ? <activeRouteComponent.element /> : null
  }

  if (!prefsReady) return <div className='boot-blank' />

  if (isFirstLoading) return <ScreenLoader />

  if (installChoice.current === 'pending') {
    const showGuide =
      platform !== 'desktop' &&
      !Capacitor.isNativePlatform() &&
      isProd &&
      !isPwaInstalled &&
      (platform === 'ios' || isInstallable)
    installChoice.current = showGuide ? 'guide' : 'app'
  }

  if (installChoice.current === 'guide') {
    return (
      <main
        className={`main ${prefs.isDarkMode ? 'dark-mode' : ''} ${
          prefs.favoriteColor || ''
        }`}
      >
        <div className=''>
          <PwaInstall
            promptInstall={promptInstall}
            platform={platform}
            isInstallable={isInstallable}
          />
        </div>
      </main>
    )
  }

  const showInstallBanner =
    installChoice.current === 'app' &&
    platform === 'android' &&
    !Capacitor.isNativePlatform() &&
    isProd &&
    !isPwaInstalled &&
    isInstallable &&
    !bannerDismissed &&
    !!user

  if (isDashboard) {
    return <TrainerDashboard />
  }

  if ((user && !user.currGoal) || (user && !user.goals.length)) {
    return (
      <>
        <UserMsg />
        <FirstGoalEdit />
      </>
    )
  }

  return (
    <>
      <UserMsg />
      <Prefs />

      {traineeUser && <TraineeUserCard />}

      <main
        className={`main ${prefs.isDarkMode ? 'dark-mode' : ''} ${
          user ? '' : 'no-user'
        } ${prefs.favoriteColor || ''} ${isNative ? 'native' : ''}`}
      >
        <SlideAnimation
          motionKey={activeRoute}
          direction={slideDirection}
          duration={0.25}
          className={`main-animation-container ${timer ? 'has-timer' : ''}`}
        >
          {!user ? (
            <div className='page-container login-sign-up-container'>
              {/* <AppHeader /> */}

              <SignIn />
            </div>
          ) : (
            <div key={activeRoute}>{_getActiveRouteComponent()}</div>
          )}
        </SlideAnimation>
      </main>
      <Timer />
      {showInstallBanner && (
        <InstallBanner
          onInstall={promptInstall}
          onDismiss={() => setBannerDismissed(true)}
        />
      )}
      {user && (
        <FixedBottomNavigation
          routes={filteredRoutes}
          activeRoute={activeRoute}
        />
      )}
    </>
  )
}

export default App
