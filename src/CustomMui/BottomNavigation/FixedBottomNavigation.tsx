import React, { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Box from '@mui/material/Box'
import CssBaseline from '@mui/material/CssBaseline'
import BottomNavigation from '@mui/material/BottomNavigation'
import BottomNavigationAction from '@mui/material/BottomNavigationAction'
import { SlideDialog } from '../../components/SlideDialog/SlideDialog'
import SpeedDial from '@mui/material/SpeedDial'

import Paper from '@mui/material/Paper'
import AddIcon from '@mui/icons-material/Add'

import { mainRoutes, Route } from '../../assets/routes/routes'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import {
  setIsAddModal,
  setSlideDirection,
} from '../../store/actions/system.actions'
import { setSelectedDiaryDay } from '../../store/actions/user.actions'
import { showErrorMsg } from '../../services/event-bus.service'
import { smoothScroll } from '../../services/util.service'
import { setActiveRoute } from '../../store/actions/system.actions'
import { capacitorService } from '../../services/capacitor.service'
import { ChatUnreadBadge } from '../ChatUnreadBadge/ChatUnreadBadge'
import { ItemDetails } from '../../components/ItemDetails/ItemDetails'
import {
  setItem,
  setAiSuggestion,
  setAiDraftItem,
} from '../../store/actions/item.actions'
import { estimateToItem } from '../../services/aiLog/aiLog.mapper'
import type { AiLogEstimate } from '../../types/aiLog/AiLog'
import { PressRipple } from '../PressRipple/PressRipple'
import { AddFoodDialog } from './AddFoodDialog/AddFoodDialog'
import { addFoodDialogNs } from './AddFoodDialog/locals'
import './AddFoodDialog/locals'

export function FixedBottomNavigation(props: {
  routes: Route[]
  activeRoute: string
  centerAction?: {
    icon?: React.ReactNode
    onClick?: () => void
    ariaLabel?: string
  }
}) {
  const { t } = useTranslation()
  const { t: tAddFood } = useTranslation(addFoodDialogNs)
  const { activeRoute } = props
  const [value, setValue] = React.useState(0)
  const ref = React.useRef<HTMLDivElement>(null)

  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )
  const isNative = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isNative
  )

  const isAddModal = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.isAddModal
  )

  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user
  )

  const selectedDay = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.selectedDay
  )

  const timer = useSelector(
    (stateSelector: RootState) => stateSelector.workoutModule.timer
  )
  const workoutsUnreadCount = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.workoutsUnreadCount
  )
  const userUnreadCount = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.userUnreadCount
  )
  const aiSuggestion = useSelector(
    (stateSelector: RootState) => stateSelector.itemModule.aiSuggestion
  )

  const [searchModalOpen, setSearchModalOpen] = useState(false)
  const [isAiDetailsOpen, setIsAiDetailsOpen] = useState(false)

  const [currIndex, setCurrIndex] = useState(0)

  const filteredRoutes = useMemo(() => {
    // Show only Dashboard, Diary, Workouts, and User in bottom navigation
    return props.routes.filter((route) => mainRoutes.includes(route.path))
  }, [props.routes])

  const midIndex = Math.floor(filteredRoutes.length / 2)
  const leftRoutes = React.useMemo(
    () => filteredRoutes.slice(0, midIndex),
    [filteredRoutes, midIndex]
  )
  const rightRoutes = React.useMemo(
    () => filteredRoutes.slice(midIndex),
    [filteredRoutes, midIndex]
  )

  useEffect(() => {
    const index = filteredRoutes.findIndex(
      (route) => route && route.path === activeRoute
    )

    if (index === -1) {
      setValue(0)
      return
    }

    setCurrIndex(index)

    if (index > 1) {
      setValue(index + 1)
    } else {
      setValue(index)
    }
  }, [activeRoute, filteredRoutes])

  useEffect(() => {
    if (!isAddModal) return
    setIsAddModal(false)
    setSearchModalOpen(true)
  }, [isAddModal])

  function closeSearchModal() {
    setSearchModalOpen(false)
  }

  function onAiEstimated(estimate: AiLogEstimate) {
    const item = estimateToItem(estimate)
    setAiSuggestion(estimate)
    setAiDraftItem(item)
    setItem(item)
    setIsAiDetailsOpen(true)
    setSearchModalOpen(false)
  }

  function closeAiDetails() {
    setIsAiDetailsOpen(false)
    setAiSuggestion(null)
    setAiDraftItem(null)
    setItem(null)
  }

  function getNavIcon(route: Route) {
    const Icon = route.icon
    if (route.path === '/user') {
      return (
        <ChatUnreadBadge
          count={userUnreadCount}
          className={prefs.favoriteColor}
        >
          <Icon />
        </ChatUnreadBadge>
      )
    }
    if (route.path !== '/lift-mate/workouts') {
      return <Icon />
    }
    return (
      <ChatUnreadBadge
        count={workoutsUnreadCount}
        className={prefs.favoriteColor}
      >
        <Icon />
      </ChatUnreadBadge>
    )
  }

  const renderSpeedDial = () => {
    return (
      <div
        className={`speed-dial-container ${isAddModal ? 'show' : ''} ${
          prefs.isDarkMode ? 'dark-mode' : ''
        } ${prefs.favoriteColor}`}
        onClick={(ev) => {
          ev.stopPropagation()
          ev.preventDefault()

          if (!isAddModal) return
          setIsAddModal(false)
        }}
      >
        <SpeedDial
          // color='primary'
          ariaLabel='SpeedDial basic example'
          aria-label={props.centerAction?.ariaLabel || 'center-action'}
          icon={<AddIcon />}
          onClick={(ev) => {
            if (!user) return showErrorMsg(t('messages.error.register'))
            ev.stopPropagation()
            setSearchModalOpen(true)

            setSelectedDiaryDay({
              ...user.loggedToday,
              weight: selectedDay?.weight,
            })
            if (isNative) {
              capacitorService.vibrate('Light')
            }
          }}
          open={false}
          className={`${prefs.isDarkMode ? 'dark-mode' : ''} ${
            prefs.favoriteColor
          }`}
          sx={{
            display: timer ? 'none' : '',
            // position: 'absolute',
          }}
        />
      </div>
    )
  }

  return (
    <>
      <Box
        sx={{ pb: 7 }}
        ref={ref}
        className={`fixed-bottom-navigation ${
          prefs.isDarkMode ? 'dark-mode' : ''
        } ${prefs.favoriteColor} ${isAddModal ? 'show' : ''}`}
      >
        <CssBaseline />

        <PressRipple>
          <Paper
            sx={{
              position: 'fixed',
              bottom: 0,
              insetInline: 0,
              zIndex: 1000,
              height: 'calc(100px)',
              borderRadius: 0,

              // paddingBottom: '1.5em',
            }}
            elevation={0}
            className={`navigation ${prefs.favoriteColor} ${
              prefs.isDarkMode ? 'dark-mode' : ''
            }`}
          >
            <Box sx={{ position: 'relative' }}>
              {!user?.isFixedMenu && renderSpeedDial()}
              <BottomNavigation
                showLabels
                value={value}
                onChange={(_, newValue) => {
                  setValue(newValue)
                }}
                className={`${prefs.favoriteColor} ${
                  prefs.isDarkMode ? 'dark-mode' : ''
                }`}
              >
                {leftRoutes.map((route, index) => {
                  if (!route) return null
                  return (
                    <BottomNavigationAction
                      key={route.path}
                      disableRipple
                      label={t(route.titleKey)}
                      icon={getNavIcon(route)}
                      onClick={() => {
                        setSlideDirection(index < currIndex ? -1 : 1)

                        if (route.path === activeRoute) {
                          smoothScroll()
                        } else {
                          setActiveRoute(route.path)
                        }
                      }}
                      className={`${prefs.favoriteColor}`}
                    />
                  )
                })}

                {/* Spacer to balance layout under the centered FAB */}
                <BottomNavigationAction
                  disableRipple
                  sx={{ visibility: 'hidden' }}
                />

                {rightRoutes.map((route, index) => {
                  if (!route) return null
                  return (
                    <BottomNavigationAction
                      key={route.path}
                      disableRipple
                      label={t(route.titleKey)}
                      icon={getNavIcon(route)}
                      onClick={() => {
                        setSlideDirection(
                          index + leftRoutes.length > currIndex ? 1 : -1
                        )

                        if (route.path === activeRoute) {
                          smoothScroll()
                        } else {
                          setActiveRoute(route.path)
                        }
                      }}
                      className={`${prefs.favoriteColor}`}
                    />
                  )
                })}
              </BottomNavigation>
            </Box>
          </Paper>
        </PressRipple>
      </Box>

      <SlideDialog
        open={searchModalOpen}
        onClose={closeSearchModal}
        component={<AddFoodDialog onEstimated={onAiEstimated} />}
        title={tAddFood('food')}
        type='full'
      />

      <SlideDialog
        open={isAiDetailsOpen}
        onClose={closeAiDetails}
        component={<ItemDetails aiSuggestion={aiSuggestion} />}
        title={t('nav.aiLog')}
        type='full'
      />
    </>
  )
}
