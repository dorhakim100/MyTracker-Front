// import { userService } from '../../services/user/user.service'

import { Prefs } from '../../types/system/Prefs.ts'
import { getDefaultsPrefs } from '../../services/system/system.service.ts'

export const LOADING_START = 'LOADING_START'
export const LOADING_DONE = 'LOADING_DONE'
export const SET_IS_FIRST_LOADING = 'SET_IS_FIRST_LOADING'
export const SET_IS_HEADER = 'SET_IS_HEADER'
export const SET_IS_ACCESSIBILITY = 'SET_IS_ACCESSIBILITY'
export const SET_IS_PREFS = 'SET_IS_PREFS'
export const SET_PREFS = 'SET_PREFS'
export const SET_IS_ADD_MODAL = 'SET_IS_ADD_MODAL'
export const SET_IS_MODAL = 'SET_IS_MODAL'
export const SET_MODAL_MESSAGE = 'SET_MODAL_MESSAGE'
export const SET_SHOWED_UPDATE_MESSAGE = 'SET_SHOWED_UPDATE_MESSAGE'
export const SET_SLIDE_DIRECTION = 'SET_SLIDE_DIRECTION'
export const SET_NAVIGATE_TO = 'SET_NAVIGATE_TO'
export const SET_APP = 'SET_APP'
export const SET_IS_NATIVE = 'SET_IS_NATIVE'
export const SET_IS_DASHBOARD = 'SET_IS_DASHBOARD'
export const SET_ACTIVE_ROUTE = 'SET_ACTIVE_ROUTE'
export const SET_IS_LOCAL_NOTIFICATIONS_PERMITTED = 'SET_IS_LOCAL_NOTIFICATIONS_PERMITTED'
export const SET_WORKOUTS_UNREAD_COUNT = 'SET_WORKOUTS_UNREAD_COUNT'
export const SET_USER_UNREAD_COUNT = 'SET_USER_UNREAD_COUNT'
export interface SystemState {
  isLoading: boolean
  prefs: Prefs
  isAddModal: boolean
  isAccessibility: boolean
  isFirstLoading: boolean
  isPrefs: boolean
  isModal: boolean
  modalMessage: string
  slideDirection: number
  navigateTo: string
  isNative: boolean
  isDashboard: boolean
  activeRoute: string
  isLocalNotificationsPermitted: boolean
  workoutsUnreadCount: number
  userUnreadCount: number
}

const initialState: SystemState = {
  isLoading: false,
  prefs: getDefaultsPrefs(),
  isAddModal: false,
  isAccessibility: false,
  isPrefs: false,
  isFirstLoading: true,
  isModal: false,
  modalMessage: '',
  slideDirection: 1,
  navigateTo: '',
  isNative: false,
  isDashboard: false,
  activeRoute: '/',
  isLocalNotificationsPermitted: false,
  workoutsUnreadCount: 0,
  userUnreadCount: 0,
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function systemReducer(state = initialState, action: any = {}) {
  switch (action.type) {
    case LOADING_START:
      return { ...state, isLoading: true }
    case LOADING_DONE:
      return { ...state, isLoading: false }
    case SET_IS_ACCESSIBILITY:
      return { ...state, isAccessibility: action.isAccessibility }
    case SET_IS_FIRST_LOADING:
      return { ...state, isFirstLoading: action.isFirstLoading }
    case SET_IS_ADD_MODAL:
      return { ...state, isAddModal: action.isAddModal }
    case SET_IS_PREFS:
      return { ...state, isPrefs: action.isPrefs }
    case SET_PREFS:
      return { ...state, prefs: action.prefs }
    case SET_IS_MODAL:
      return { ...state, isModal: action.isModal }
    case SET_MODAL_MESSAGE:
      return { ...state, modalMessage: action.modalMessage }
    case SET_SHOWED_UPDATE_MESSAGE:
      return { ...state, showedUpdateMessage: action.showedUpdateMessage }
    case SET_SLIDE_DIRECTION:
      return { ...state, slideDirection: action.slideDirection }
    case SET_NAVIGATE_TO:
      return { ...state, navigateTo: action.navigateTo }
    case SET_APP:
      return { ...state, app: action.app }
    case SET_IS_NATIVE:
      return { ...state, isNative: action.isNative }
    case SET_IS_DASHBOARD:
      return { ...state, isDashboard: action.isDashboard }
    case SET_ACTIVE_ROUTE:
      return { ...state, activeRoute: action.activeRoute }
    case SET_IS_LOCAL_NOTIFICATIONS_PERMITTED:
      return { ...state, isLocalNotificationsPermitted: action.isLocalNotificationsPermitted }
    case SET_WORKOUTS_UNREAD_COUNT:
      return { ...state, workoutsUnreadCount: action.workoutsUnreadCount }
    case SET_USER_UNREAD_COUNT:
      return { ...state, userUnreadCount: action.userUnreadCount }
    default:
      return state
  }
}
