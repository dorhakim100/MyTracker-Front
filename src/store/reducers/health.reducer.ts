export const SET_PERMITTED = 'SET_PERMITTED'
export const SET_GOOGLE_HEALTH_CONNECTED = 'SET_GOOGLE_HEALTH_CONNECTED'
export const SET_STEPS = 'SET_STEPS'
export const SET_BURNED_CALORIES = 'SET_BURNED_CALORIES'
export const SET_DISTANCE = 'SET_DISTANCE'
export const SET_FLIGHTS_CLIMBED = 'SET_FLIGHTS_CLIMBED'
export const SET_HEALTH_SNAPSHOT = 'SET_HEALTH_SNAPSHOT'
export const SET_HEALTH_LOADING = 'SET_HEALTH_LOADING'
export interface HealthState {
  permitted: boolean
  googleHealthConnected: boolean
  steps: number
  burnedCalories: number
  distance: number
  flightsClimbed: number
  healthLoading: boolean
}

const initialState: HealthState = {
  permitted: false,
  googleHealthConnected: false,
  steps: 0,
  burnedCalories: 0,
  distance: 0,
  flightsClimbed: 0,
  healthLoading: true,
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function healthReducer(state = initialState, action: any): HealthState {
  let newState = state
  switch (action.type) {
    case SET_PERMITTED:
      newState = { ...state, permitted: action.permitted }
      break
    case SET_GOOGLE_HEALTH_CONNECTED:
      newState = {
        ...state,
        googleHealthConnected: action.googleHealthConnected,
      }
      break
    case SET_STEPS:
      newState = { ...state, steps: action.steps }
      break
    case SET_BURNED_CALORIES:
      newState = { ...state, burnedCalories: action.burnedCalories }
      break
    case SET_DISTANCE:
      newState = { ...state, distance: action.distance }
      break
    case SET_FLIGHTS_CLIMBED:
      newState = { ...state, flightsClimbed: action.flightsClimbed }
      break
    case SET_HEALTH_SNAPSHOT:
      newState = {
        ...state,
        steps: action.steps,
        burnedCalories: action.burnedCalories,
        distance: action.distance,
        flightsClimbed: action.flightsClimbed,
      }
      break
    case SET_HEALTH_LOADING:
      newState = { ...state, healthLoading: action.healthLoading }
      break
    default:
      newState = state
  }
  return newState
}
