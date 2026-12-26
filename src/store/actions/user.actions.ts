import { store } from '../store'
import { userService } from '../../services/user/user.service'
import { clearStepsWidgetAuth } from '../../services/widget/steps-widget.service'

import {
  SET_USER,
  SET_USERS,
  REMOVE_USER,
  SET_WATCHED_USER,
  SET_USER_TO_EDIT,
  SET_SELECTED_DAY,
  SET_TRAINEE_USER,
  REMOVE_TRAINEE_USER,
  SET_TRAINEE_USERS,
  ADD_TRAINEE,
  SET_MENU,
  SET_MENUS,
  // SET_USER_FILTER,
} from '../reducers/user.reducer'

import { UserFilter } from '../../types/userFilter/UserFilter'
import { UserCred } from '../../types/userCred/UserCred'
import { User, UserSettings } from '../../types/user/User'
import { Item } from '../../types/item/Item'
import { Log } from '../../types/log/Log'
import { LoggedToday } from '../../types/loggedToday/LoggedToday'
import { syncUserStreaks, withTodayStreaks } from './streak.actions'
import { dayService } from '../../services/day/day.service'
import { addFavoriteItem, removeFavoriteItem } from './item.actions'
import { mealService } from '../../services/meal/meal.service'
import { Meal } from '../../types/meal/Meal'
import {
  ActivityLevel,
  bmrService,
  Gender,
} from '../../services/bmr/bmr.service'
import {
  getTrackedMacros,
  suggestExtraMacros,
} from '../../services/macros/extra-macros.service'
import { caloriesForTarget } from '../../services/macros/macros.service'
import { Goal } from '../../types/goal/Goal'
import { goalService } from '../../services/goal/goal.service'
import { setIsFirstLoading } from './system.actions'
import { AddTraineeForm } from '../../pages/TrainerDashboard/pages/Trainees/Trainees'
import { Menu } from '../../types/menu/Menu'
import { menuService } from '../../services/menu/menu.service'
import { loadGoogleHealthConnection, setHealthData } from './health.actions'
import { socketService } from '../../services/socket/socket.service'

export async function loadUsers(filter: UserFilter) {
  try {
    // store.dispatch({ type: SET_USER_FILTER, filter })
    const users = await userService.getUsers(filter)
    store.dispatch({ type: SET_USERS, users })
    return users
  } catch (err) {
    throw err
  }
}

export async function removeUser(userId: string) {
  try {
    await userService.remove(userId)
    store.dispatch({ type: REMOVE_USER, userId })
    setUserToEdit(null)
    setSelectedDiaryDay(null)
  } catch (err) {
    throw err
  }
}

export async function login(credentials: UserCred) {
  try {
    await logout()

    const retrived = await userService.login(credentials)

    if (!retrived) {
      return null
    }

    return hydrateLoggedInUser(retrived)
  } catch (err) {
    throw err
  }
}

export async function loginWithGoogle(code: string, isRemember = false) {
  try {
    await logout()

    const retrived = await userService.loginWithGoogle(code, isRemember)

    if (!retrived) {
      return null
    }

    return hydrateLoggedInUser(retrived)
  } catch (err) {
    throw err
  }
}

export async function loginWithGoogleNative(
  user: User,
  loginToken: string,
  isRemember = false
) {
  try {
    await logout()

    const retrived = await userService.loginWithGoogleNative(
      user,
      loginToken,
      isRemember
    )

    if (!retrived) {
      return null
    }

    return hydrateLoggedInUser(retrived)
  } catch (err) {
    throw err
  }
}

function hydrateLoggedInUser(retrived: User) {
  const user = {
    ...retrived,
    meals: retrived.meals.map((meal: Meal) => mealService.modifyMeal(meal)),
  }

  store.dispatch({
    type: SET_USER,
    user: user,
  })
  syncUserStreaks()

  setSelectedDiaryDay(user.loggedToday)
  setUserToEdit(user)
  void socketService.connect(user._id)
  return user
}

export async function deleteAccount(user: User) {
  try {
    await userService.remove(user._id)
  } catch (err) {
    throw err
  }
}

export async function handleGuestMode() {
  try {
    await _loginWithGuest()
  } catch (err) {
    throw err
  }
}

async function _loginWithGuest() {
  try {
    const credentials = {
      // id: makeId(),
      fullname: 'Guest',
      password: 'Guest',
      email: 'Guest@guest.com',
      isGuest: true,
      details: {
        fullname: 'Guest',
        birthdate: 951955200000,
        height: 170,
        gender: 'male' as Gender,
        imgUrl: '',
        activity: 'sedentary' as ActivityLevel,
      },
    }
    const user = await userService.signup(credentials)

    store.dispatch({
      type: SET_USER,
      user: user,
    })
    // socketService.login(user._id)
    return user
  } catch (err) {
    throw err
  }
}

export async function updateUser(userToUpdate: User) {
  try {
    const saved = await userService.update(userToUpdate)

    const { user, traineeUser, trainees } = store.getState().userModule

    if (user?._id === userToUpdate._id) {
      store.dispatch({
        type: SET_USER,
        user: saved,
      })
      syncUserStreaks()
    }

    if (traineeUser?._id === userToUpdate._id) {
      setTraineeUser(saved)
      const traineeIdx = trainees.findIndex((t) => t._id === saved._id)
      if (traineeIdx !== -1) {
        const updatedTrainees = [...trainees]
        updatedTrainees[traineeIdx] = saved
        setTrainees(updatedTrainees)
      }
    }

    return saved
  } catch (err) {
    throw err
  }
}

function patchUserSettings(userId: string, settings: UserSettings) {
  const { user, traineeUser, trainees } = store.getState().userModule

  if (user?._id === userId) {
    store.dispatch({
      type: SET_USER,
      user: { ...user, ...settings },
    })
  }

  if (traineeUser?._id === userId) {
    setTraineeUser({ ...traineeUser, ...settings })
  }

  const traineeIdx = trainees.findIndex((trainee) => trainee._id === userId)
  if (traineeIdx !== -1) {
    const next = [...trainees]
    next[traineeIdx] = { ...next[traineeIdx], ...settings }
    setTrainees(next)
  }
}

function currentUserSettings(
  userId: string,
  settings: UserSettings
): UserSettings {
  const { user, traineeUser, trainees } = store.getState().userModule
  let source = trainees.find((trainee) => trainee._id === userId)
  if (traineeUser?._id === userId) source = traineeUser
  if (user?._id === userId) source = user

  const previous: UserSettings = {}
  for (const key of Object.keys(settings) as Array<keyof UserSettings>) {
    previous[key] = source?.[key] as never
  }
  return previous
}

export async function updateUserSettings(
  userId: string,
  settings: UserSettings
) {
  const previous = currentUserSettings(userId, settings)
  patchUserSettings(userId, settings)

  try {
    const saved = await userService.updateSettings(userId, settings)
    patchUserSettings(userId, saved)
    return saved
  } catch (err) {
    patchUserSettings(userId, previous)
    throw err
  }
}

/** Gives a tracked macro its first target. It never replaces a saved one. */
export async function addMissingExtraTargets(userId: string) {
  const { user } = store.getState().userModule
  if (user?._id !== userId || !user.currGoal?._id) return

  const missing = getTrackedMacros(user).filter(
    (macro) => user.currGoal.macros[macro] == null
  )
  if (!missing.length) return

  const calories = caloriesForTarget(
    bmrService.getBmrByUser(user),
    user.currGoal.target
  )
  const currGoal = await goalService.save({
    ...user.currGoal,
    macros: {
      ...user.currGoal.macros,
      ...suggestExtraMacros(missing, calories),
    },
  })

  const current = store.getState().userModule.user
  if (current?._id !== userId) return
  const nextUser = { ...current, currGoal }
  optimisticUpdateUser(nextUser)
  await userService.saveLoggedinUser(nextUser)
}

export async function refreshLoggedInUser(userId: string) {
  const fresh = await userService.getById(userId)
  const saved = await userService.saveLoggedinUser(fresh)
  store.dispatch({ type: SET_USER, user: saved })
  return saved
}

export function optimisticUpdateUser(userToUpdate: User) {
  store.dispatch({
    type: SET_USER,
    user: withTodayStreaks(userToUpdate),
  })
}

export function setUserToEdit(
  userToEdit: User | (User & { meals: Meal[] | string[] }) | null
) {
  store.dispatch({
    type: SET_USER_TO_EDIT,
    userToEdit,
  })
}

export async function signup(credentials: UserCred) {
  try {
    await logout()

    const user = await userService.signup(credentials)
    store.dispatch({
      type: SET_USER,
      user,
    })

    setUserToEdit(user)
    void socketService.connect(user._id)
    return user
  } catch (err) {
    throw err
  }
}

export async function logout(shouldClearRemember: boolean = true) {
  try {
    await clearStepsWidgetAuth()
    socketService.disconnect()
    await userService.logout(shouldClearRemember)
    store.dispatch({
      type: SET_USER,
      user: null,
    })
    setSelectedDiaryDay(null)
    setUserToEdit(null)
  } catch (err) {
    throw err
  }
}

export async function loadUser(userId: string) {
  try {
    const user = await userService.getById(userId)

    store.dispatch({ type: SET_WATCHED_USER, user })
    return user
  } catch (err) {
    throw err
  }
}

export async function handleFavorite(item: Item, user: User) {
  try {
    let favoriteArray = user.favoriteItems || []

    if (item.items && item.items.length > 0) {
      const hasMeal = user.meals.some((meal: Meal) => meal._id === item._id)

      const newMeals = hasMeal
        ? user.meals.filter((meal: Meal) => meal._id !== item._id)
        : [...user.meals, item]
      const userToSave = {
        ...user,
        meals: newMeals,
      }

      await updateUser(userToSave as User)
      return
    }

    if (!item.searchId) return

    if (favoriteArray.includes(item.searchId)) {
      favoriteArray = favoriteArray.filter((id: string) => id !== item.searchId)
      // await searchService.removeFromCache(item, FAVORITE_CACHE)
      removeFavoriteItem(item)
    } else {
      // await searchService.addToCache(item, FAVORITE_CACHE)
      favoriteArray.push(item.searchId)
      addFavoriteItem(item)
    }

    const userToSave = {
      ...user,
      favoriteItems: [...favoriteArray],
    }

    await updateUser(userToSave)
  } catch (err) {
    console.log('err', err)
    throw err
  }
}

export async function setRemembered() {
  try {
    setIsFirstLoading(true)
    const remembered = await userService.getRememberedUser()
    const restored = remembered || (await userService.getLoggedinUser())

    if (!restored) return

    const user = {
      ...restored,
      meals:
        restored.meals?.map((meal: Meal) => mealService.modifyMeal(meal)) || [],
    }

    store.dispatch({
      type: SET_USER,
      user,
    })
    syncUserStreaks()

    await loadGoogleHealthConnection(user._id)
    await setHealthData()

    setUserToEdit(user as User & { meals: Meal[] | string[] })
    void socketService.connect(user._id)
  } catch (err) {
    throw err
  } finally {
    setIsFirstLoading(false)
  }
}

export function removeLogAction(log: Log, loggedToday: LoggedToday) {
  const logs = loggedToday.logs
  if (!logs) throw new Error('No logs found')

  // const isSameLog = (l: Log) =>
  //   (log._id && l._id === log._id) ||
  //   (l.itemId === log.itemId && l.time === log.time && l.meal === log.meal)

  // const newLogs = logs.filter((l) => !isSameLog(l))

  const newLogs = logs.filter((l) => l._id !== log._id)

  if (newLogs.length === logs.length) throw new Error('No log found')

  const newCalories = newLogs.reduce((acc, lg) => acc + lg.macros.calories, 0)

  const newLoggedToday = {
    ...loggedToday,
    logs: newLogs,
    calories: newCalories,
  }

  setSelectedDiaryDay(newLoggedToday)

  return newLoggedToday
}

export function setSelectedDiaryDay(selectedDay: LoggedToday | null) {
  store.dispatch({
    type: SET_SELECTED_DAY,
    selectedDay,
  })
}

export async function handleDiaryDayChange(
  dateToCheck: string,
  user: User
  // traineeUser: User | null
) {
  try {
    // const userToCheck = traineeUser ? traineeUser : user
    const userToCheck = user
    const filter = {
      date: dateToCheck,
      userId: userToCheck._id,
    }

    if (!user) return

    // const diaryDay = traineeUser
    //   ? traineeUser?.loggedToday?.date
    //   : user?.loggedToday?.date

    const diaryDay = user?.loggedToday?.date

    if (diaryDay === dateToCheck) return

    const diaryDayChange = await dayService.query(filter)

    setSelectedDiaryDay(diaryDayChange)
    const newUser = {
      ...userToCheck,
      loggedToday: diaryDayChange,
    }
    const traineeUser = store.getState().userModule.traineeUser

    if (!traineeUser) {
      optimisticUpdateUser(newUser)
    } else {
      setTraineeUser(newUser)
      const trainees = store.getState().userModule.trainees
      const traineeIdx = trainees.findIndex(
        (trainee) => trainee._id === newUser._id
      )
      if (traineeIdx !== -1) {
        trainees[traineeIdx] = newUser
        setTrainees(trainees)
      }
    }
    return newUser.loggedToday
  } catch (err) {
    throw err
  }
}

export async function handleFirstGoal(goal: Goal, user: User) {
  try {
    goal.userId = user._id
    if (!goal.title) goal.title = 'My Goal'

    const savedGoal = await goalService.save(goal)

    const newUser = {
      ...user,
      goals: [savedGoal],
    }
    optimisticUpdateUser(newUser)

    await updateUser(newUser)
  } catch (err) {
    throw err
  }
}

export function setTraineeUser(traineeUser: User) {
  store.dispatch({
    type: SET_TRAINEE_USER,
    traineeUser,
  })
}

export function removeTraineeUser() {
  store.dispatch({ type: REMOVE_TRAINEE_USER })
}

export function setTrainees(trainees: User[]) {
  store.dispatch({ type: SET_TRAINEE_USERS, trainees })
}

export async function addTrainee(traineeForm: AddTraineeForm) {
  try {
    const trainee = await userService.addTrainee(traineeForm)
    store.dispatch({ type: ADD_TRAINEE, trainee })
    return trainee
  } catch (error) {
    throw error
  }
}

export function setMenu(menu: Menu | null) {
  store.dispatch({ type: SET_MENU, menu })
}

export function setMenus(menus: Menu[]) {
  store.dispatch({ type: SET_MENUS, menus })
}

export async function loadMenus(userId: string) {
  if (!userId) return
  try {
    const menus = await menuService.query({ userId })

    setMenus(menus)
    const selected = menus.find((menu: Menu) => menu.isSelected)
    if (selected) {
      setMenu(selected)
    }
  } catch (err) {
    throw err
  }
}
