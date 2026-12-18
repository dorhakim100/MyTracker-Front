import { httpService } from '../http.service'
import { Set } from '../../types/exercise/Exercise'
import { SetFilter } from '../../types/setFilter/SetFilter'
import { SetChartFilter, SetChartSeries } from '../../types/chart/ChartSeries'

const KEY = 'set'

export const setService = {
  query,
  getChart,
  getById,
  save,
  saveSets,
  remove,
  saveSetBySessionIdAndExerciseId,
  removeSetBySessionIdAndExerciseId,
  removeSetById,
  removeSetsBySessionIdAndExerciseId,
  getSetsBySessionIdAndExerciseId,
  getEmptySet,
}

async function query(filterBy: SetFilter = {}) {
  try {
    const sets = await httpService.get(KEY, filterBy)
    return sets
  } catch (err) {
    throw err
  }
}

async function getChart(filterBy: SetChartFilter): Promise<SetChartSeries> {
  try {
    return await httpService.get(`${KEY}/chart`, filterBy)
  } catch (err) {
    throw err
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getById(setId: string, filter: any) {
  try {
    const res = await httpService.get(`${KEY}/${setId}`, filter)
    return res
  } catch (err) {
    throw err
  }
}

async function remove(setId: string) {
  try {
    return await httpService.delete(`${KEY}/${setId}`, null)
  } catch (err) {
    throw err
  }
}

async function save(set: Set & { _id?: string }) {
  try {
    let savedSet
    if (set._id) {
      savedSet = await httpService.put(`${KEY}/${set._id}`, set)
    } else {
      savedSet = await httpService.post(KEY, set)
    }
    return savedSet
  } catch (err) {
    throw err
  }
}

async function saveSets(sets: (Set & { userId?: string })[]) {
  try {
    const savedSets = await httpService.post(`${KEY}/bulk-save`, sets)
    return savedSets
  } catch (err) {
    throw err
  }
}

async function saveSetBySessionIdAndExerciseId(
  sessionId: string,
  exerciseId: string,
  set: Set | (Set & { userId: string }),
  setIndex: number,
  isNew: boolean
) {
  try {
    if (!isNew && set.setId) {
      const fields = { ...set }
      delete fields.setNumber
      delete fields.setId
      delete fields._id
      return httpService.put(`${KEY}/${set.setId}`, fields)
    }
    const savedSet = await httpService[isNew ? 'post' : 'put'](
      `${KEY}/session/${sessionId}/exercise/${exerciseId}/${setIndex}`,
      set
    )

    return savedSet
  } catch (err) {
    throw err
  }
}

async function removeSetById(setId: string, orderedSetIds: string[]) {
  try {
    await httpService.delete(`${KEY}/${setId}`, { orderedSetIds })
  } catch (err) {
    throw err
  }
}

async function removeSetBySessionIdAndExerciseId(
  sessionId: string,
  exerciseId: string,
  setIndex: number,
  orderedSetIds: string[] = []
) {
  try {
    await httpService.delete(
      `${KEY}/session/${sessionId}/exercise/${exerciseId}/${setIndex}`,
      { orderedSetIds }
    )
  } catch (err) {
    throw err
  }
}

async function removeSetsBySessionIdAndExerciseId(
  sessionId: string,
  exerciseId: string
) {
  try {
    await httpService.delete(
      `${KEY}/session/${sessionId}/exercise/${exerciseId}`,
      null
    )
  } catch (err) {
    throw err
  }
}

async function getSetsBySessionIdAndExerciseId(
  sessionId: string,
  exerciseId: string
) {
  try {
    const sets = await httpService.get(
      `${KEY}/session/${sessionId}/exercise/${exerciseId}`,
      {}
    )
    return sets
  } catch (err) {
    throw err
  }
}

function getEmptySet(): Set {
  return {
    reps: {
      expected: 8,
      actual: 8,
    },
    weight: {
      expected: 15,
      actual: 15,
    },
  }
}
