import { httpService } from '../http.service'
import { indexedDbService } from '../indexeddb.service'

const STORAGE_KEY_LOGGEDIN_USER = 'loggedinUser'
const STORAGE_KEY_REMEMBERED_USER = 'rememberedUser'
const REMEMBER_STORE = 'remember'
const REMEMBER_RECORD_ID = STORAGE_KEY_REMEMBERED_USER

import { User, UserDetails, UserSettings } from '../../types/user/User'
import { UserCred } from '../../types/userCred/UserCred'
import { UserFilter } from '../../types/userFilter/UserFilter'
import { searchService } from '../search/search-service'
import { setFavoriteItems } from '../../store/actions/item.actions'
import { Gender } from '../bmr/bmr.service'
import { MealItem } from '../../types/mealItem/MealItem'
import { Meal } from '../../types/meal/Meal'
import { searchTypes } from '../../assets/config/search-types'
import { isBarcodeSearchId } from '../item/item-id.service'
import {
  APPROVED_STATUS,
  REJECTED_STATUS,
} from '../../assets/config/request-statuses'
import { AddTraineeForm } from '../../pages/TrainerDashboard/pages/Trainees/Trainees'
import { TrainerPeoplePage } from '../../types/trainerRequest/TrainerRequest'
import { completeGoogleAuth } from '../auth/google-auth.service'
import { healthService } from '../health/health.service'
// import { getPrefs, setPrefs } from '../system/system.service'

export const userService = {
  login,
  logout,
  signup,
  loginWithGoogle,
  loginWithGoogleNative,
  getUsers,
  getById,
  getPublicById,
  remove,
  update,
  updateSettings,
  requestTrainee,
  getRequests,
  getPendingTraineeRequests,
  updateRequest,
  listTrainerPeople,
  updateTrainerRequest,
  updateTrainerDisplay,
  getLoggedinUser,
  getDefaultFilter,
  saveLoggedinUser,
  getEmptyUser,
  getRememberedById,
  getRememberedUser,
  addTrainee,
  // getMaxPage,
}

async function getUsers(filter: UserFilter) {
  try {
    const users = await httpService.get(`user`, filter)

    return users
  } catch (err) {
    throw err
  }
}

async function getPublicById(userId: string) {
  try {
    return await httpService.get(`user/public/${userId}`, null)
  } catch (err) {
    throw err
  }
}

async function getById(userId: string) {
  try {
    const user = await httpService.get(`user/${userId}`, {
      vendor: healthService.activityVendor(),
    })
    return user
  } catch (err) {
    throw err
  }
}
async function getRememberedById(userId: string) {
  try {
    const data = await httpService.get(`user/remember/${userId}`, {
      vendor: healthService.activityVendor(),
    })
    const loginToken = data?.loginToken
    const user = data?.user && loginToken ? data.user : data

    if (loginToken && user?._id) {
      await indexedDbService.put(REMEMBER_STORE, {
        _id: REMEMBER_RECORD_ID,
        userId: user._id,
        token: loginToken,
      })
    }

    return user
  } catch (err) {
    throw err
  }
}

async function remove(userId: string) {
  try {
    return await httpService.delete(`user/${userId}`, null)
  } catch (err) {
    throw err
  }
}

async function update(user: User) {
  try {
    const { _id } = user

    let mealsIds
    let goalsIds
    if (user.meals) mealsIds = user.meals.map((meal) => meal._id)
    if (user.goals) goalsIds = user.goals.map((goal) => goal._id)
    // const weightsIds = user.weights.map((weight) => weight._id)
    const userToSend = {
      _id: user._id,
      details: user.details,
      email: user.email,
      favoriteItems: user.favoriteItems,
      lastWeight: user.lastWeight,
      loggedToday: user.loggedToday,
      isFixedMenu: user.isFixedMenu,

      mealsIds,
      goalsIds,
    }

    const savedUser = await httpService.put(
      `user/${_id}?vendor=${healthService.activityVendor()}`,
      userToSend
    )

    //await getLoggedinUser() // Might not work because its defined in the main service???

    delete savedUser.password
    return savedUser
  } catch (err) {
    throw err
  }
}

async function updateSettings(userId: string, settings: UserSettings) {
  try {
    const saved = await httpService.put(`user/${userId}/settings`, settings)
    return saved as UserSettings
  } catch (err) {
    throw err
  }
}

async function requestTrainee(request: { trainer: string; trainee: string }) {
  try {
    return await httpService.post(`trainer-request`, request)
  } catch (err) {
    throw err
  }
}

async function getRequests(trainerId?: string, traineeId?: string) {
  try {
    if (traineeId) {
      return await httpService.get(`trainer-request/trainee/${traineeId}`, null)
    }
    return await httpService.get(`trainer-request/trainer/${trainerId}`, null)
  } catch (err) {
    throw err
  }
}

async function getPendingTraineeRequests(traineeId: string) {
  try {
    return await httpService.get(
      `trainer-request/trainee/${traineeId}/pending`,
      null
    )
  } catch (err) {
    throw err
  }
}

async function updateRequest(
  requestId: string,
  status: typeof APPROVED_STATUS | typeof REJECTED_STATUS
) {
  try {
    const path = status === APPROVED_STATUS ? 'approve' : status
    return await httpService.put(`trainer-request/${requestId}/${path}`, null)
  } catch (err) {
    throw err
  }
}

const TRAINER_PAGE = 15

async function listTrainerPeople(filter: {
  trainerId: string
  txt?: string
  status?: string
  skip?: number
}): Promise<TrainerPeoplePage> {
  try {
    return await httpService.get(
      `trainer-request/trainer/${filter.trainerId}/list`,
      {
        txt: filter.txt || '',
        status: filter.status || 'all',
        skip: filter.skip || 0,
        limit: TRAINER_PAGE,
      }
    )
  } catch (err) {
    throw err
  }
}

async function updateTrainerRequest(
  requestId: string,
  action: 'cancel' | 'rerequest' | 'end'
) {
  try {
    return await httpService.put(`trainer-request/${requestId}/update`, {
      action,
    })
  } catch (err) {
    throw err
  }
}

async function updateTrainerDisplay(
  requestId: string,
  prefs: {
    showWorkouts: boolean
    showDailyMacros: boolean
    showDiary: boolean
  }
) {
  try {
    return await httpService.put(`trainer-request/${requestId}/display`, prefs)
  } catch (err) {
    throw err
  }
}
async function login(userCred: UserCred) {
  try {
    const { user, loginToken } = await httpService.post('auth/login', userCred)

    if (!user) {
      return null
    }

    await persistLoginSession(user, loginToken, userCred.isRemember)
    return saveLoggedinUser(user)
  } catch (err) {
    throw err
  }
}

async function loginWithGoogle(code: string, isRemember = false) {
  try {
    const { user, loginToken } = await completeGoogleAuth(code)

    if (!user) {
      return null
    }

    await persistLoginSession(user, loginToken, isRemember)
    return saveLoggedinUser(user)
  } catch (err) {
    throw err
  }
}

async function loginWithGoogleNative(
  user: User,
  loginToken: string,
  isRemember = false
) {
  try {
    if (!user) {
      return null
    }

    await persistLoginSession(user, loginToken, isRemember)
    return saveLoggedinUser(user)
  } catch (err) {
    throw err
  }
}

async function persistLoginSession(
  user: User,
  loginToken: string,
  isRemember?: boolean
) {
  await indexedDbService.put(REMEMBER_STORE, {
    _id: REMEMBER_RECORD_ID,
    userId: user._id,
    token: loginToken,
  })

  if (isRemember) {
    saveRememberedUser(user, loginToken)
  }

  const favoriteIDs = user.favoriteItems
  const cachedItems = await searchService.searchFavoriteItems(
    favoriteIDs,
    (completeItems) => {
      setFavoriteItems(completeItems)
    }
  )

  setFavoriteItems(cachedItems)

  user.meals.forEach((meal: Meal) => {
    meal.items.forEach((item: MealItem) => {
      if (!item.searchId) return
      const source = isBarcodeSearchId(item.searchId)
        ? searchTypes.openFoodFacts
        : searchTypes.usda
      searchService.searchById(item.searchId, source)
    })
  })
}

async function signup(userCred: UserCred) {
  try {
    const DEFAULT_BIRTHDATE = 946684800000
    const DEFAULT_HEIGHT = 170

    const userDetails: UserDetails = {
      fullname: userCred.fullname || '',
      birthdate: DEFAULT_BIRTHDATE,
      height: DEFAULT_HEIGHT,
      gender: userCred?.details?.gender || ('male' as Gender),
      imgUrl: userCred.imgUrl || '',
      activity: 'sedentary',
    }

    userCred.details = userDetails

    const { user, loginToken } = await httpService.post('auth/signup', userCred)

    if (userCred.isRemember) {
      await saveRememberedUser(user, loginToken)
    }

    return saveLoggedinUser(user)
  } catch (err) {
    throw err
  }
}

async function logout(shouldClearRemember: boolean = false) {
  sessionStorage.removeItem(STORAGE_KEY_LOGGEDIN_USER)
  try {
    if (shouldClearRemember) {
      await indexedDbService.remove(REMEMBER_STORE, REMEMBER_RECORD_ID)
    }
  } catch {}
  try {
    return await httpService.post('auth/logout', null)
  } catch (err) {
    throw err
  }
}

async function getLoggedinUser(): Promise<User | null> {
  try {
    const remembered = await getRememberedUser()

    if (!remembered) {
      const sessionStr = sessionStorage.getItem(STORAGE_KEY_LOGGEDIN_USER)

      if (!sessionStr) return null
      const logged = JSON.parse(sessionStr)
      if (!logged) return null

      const retrieved = await getById(logged._id)

      saveLoggedinUser(retrieved)
      return retrieved
    }
    saveLoggedinUser(remembered)
    return remembered
  } catch (err) {
    throw err
  }
}
async function saveLoggedinUser(user: User) {
  try {
    user = {
      _id: user._id,
      details: user.details,
      currGoal: user.currGoal,
      goals: user.goals ?? [],
      email: user.email,
      loggedToday: user.loggedToday,
      favoriteItems: user.favoriteItems ?? [],
      meals: user.meals ?? [],
      lastWeight: user.lastWeight,
      isTrainer: user.isTrainer,
      trainees: user.trainees ?? [],
      trainersIds: user.trainersIds ?? [],
      isFixedMenu: user.isFixedMenu,
      isRpeRir: user.isRpeRir,
      isWorkoutsPublic: user.isWorkoutsPublic,
      isTrackFiber: user.isTrackFiber,
      isTrackSugar: user.isTrackSugar,
      weightUnit: user.weightUnit,
      heightUnit: user.heightUnit,
      foodUnit: user.foodUnit,
      distanceUnit: user.distanceUnit,
      activeWorkoutsCount: user.activeWorkoutsCount,
      streaks: user.streaks,
      // weights: user.weights ?? [],
    }
    sessionStorage.setItem(STORAGE_KEY_LOGGEDIN_USER, JSON.stringify(user))
    return user
  } catch (err) {
    throw err
  }
}

function getEmptyUser() {
  return {
    id: '',
    password: '',
    fullname: '',
    email: '',
    imgUrl: '',
    weightLogs: [],
  }
}

function getDefaultFilter() {
  return {
    txt: '',
  }
}

async function getRememberedUser() {
  try {
    let rememberedId: string | null = null

    try {
      const rec = await indexedDbService.get<{ _id?: string; userId?: string }>(
        REMEMBER_STORE,
        REMEMBER_RECORD_ID
      )
      if (rec && rec.userId) rememberedId = rec.userId
    } catch {}

    if (!rememberedId) {
      const ls = localStorage.getItem(STORAGE_KEY_REMEMBERED_USER)
      if (ls) {
        rememberedId = ls
        try {
          await indexedDbService.put(REMEMBER_STORE, {
            _id: REMEMBER_RECORD_ID,
            userId: rememberedId,
          })
          localStorage.removeItem(STORAGE_KEY_REMEMBERED_USER)
        } catch {}
      }
    }

    if (!rememberedId) return

    const user = await getRememberedById(rememberedId)

    if (user) return saveLoggedinUser(user)
    return null
  } catch (err) {
    throw err
  }
}

async function saveRememberedUser(user: User, token: string) {
  try {
    await indexedDbService.put(REMEMBER_STORE, {
      _id: REMEMBER_RECORD_ID,
      userId: user._id,
      token: token,
    })
  } catch (err) {
    throw err
  }
}

async function addTrainee(traineeForm: AddTraineeForm) {
  try {
    const trainee = await httpService.post('user/add-trainee', traineeForm)
    return trainee
  } catch (err) {
    throw err
  }
}
