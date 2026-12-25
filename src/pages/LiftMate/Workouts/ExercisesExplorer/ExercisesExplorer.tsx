import { useSelector } from 'react-redux'
import { RootState } from '../../../../store/store'
import debounce from 'lodash/debounce'

import { ExercisesSearch } from '../../../../components/ExercisesSearch/ExercisesSearch'
import { ExerciseFilter } from '../../../../types/exerciseFilter/ExerciseFilter'
import { Exercise } from '../../../../types/exercise/Exercise'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { workoutService } from '../../../../services/workout/workout.service'
import {
  exerciseSearch,
  filterExercises,
  getMostPopularExercises,
} from '../../../../services/exersice-search/exersice-search'
import { showErrorMsg } from '../../../../services/event-bus.service'
import { setIsLoading } from '../../../../store/actions/system.actions'
import { useTranslation } from 'react-i18next'
import { ScrollHint } from '../../../../components/ScrollHint/ScrollHint'

export function ExercisesExplorer() {
  const { t } = useTranslation()
  const prefs = useSelector(
    (storeState: RootState) => storeState.systemModule.prefs,
  )

  const [exerciseFilter, setExerciseFilter] = useState<ExerciseFilter>(
    workoutService.getEmptyExerciseFilter(),
  )
  const [exerciseResults, setExerciseResults] = useState<Exercise[]>([])
  const [isMostPopularLoading, setIsMostPopularLoading] = useState(true)

  const filteredExerciseResults = useMemo(() => {
    return filterExercises(exerciseFilter, exerciseResults)
  }, [
    exerciseResults,
    exerciseFilter.muscleGroupValue,
    exerciseFilter.equipmentValue,
  ])

  const onExerciseFilterChange = (exerciseFilter: ExerciseFilter) => {
    setExerciseFilter(exerciseFilter)
  }

  const handleSearch = useCallback(async () => {
    try {
      if (!exerciseFilter.searchValue) {
        const res = getMostPopularExercises()
        setExerciseResults(res)
        setTimeout(() => {
          setIsMostPopularLoading(false)
        }, 600)
        return
      }
      setIsLoading(true)
      const results = await exerciseSearch(exerciseFilter)
      setExerciseResults(results)
    } catch {
      showErrorMsg(t('messages.error.search'))
      setExerciseResults([])
    } finally {
      setIsLoading(false)
      // setIsMostPopularLoading(false)
    }
  }, [
    exerciseFilter.searchValue,
    exerciseFilter.muscleGroupValue,
    exerciseFilter.equipmentValue,
  ])

  const latestHandleSearchRef = useRef(handleSearch)
  const debouncedRunSearch = useMemo(
    () =>
      debounce(() => {
        latestHandleSearchRef.current()
      }, 300),
    [],
  )

  useEffect(() => {
    latestHandleSearchRef.current = handleSearch
  }, [handleSearch])

  useEffect(() => {
    debouncedRunSearch()
  }, [
    exerciseFilter.searchValue,
    exerciseFilter.muscleGroupValue,
    exerciseFilter.equipmentValue,
    debouncedRunSearch,
  ])

  useEffect(() => {
    return () => debouncedRunSearch.cancel()
  }, [debouncedRunSearch])

  return (
    <div className={`exercises-explorer-container ${prefs.favoriteColor}`}>
      <ScrollHint position='bottom' justify='end' variant='strong' />
      <ExercisesSearch
        exerciseFilter={exerciseFilter}
        onExerciseFilterChange={onExerciseFilterChange}
        placeholder={t('workout.searchForExercises')}
        className={`${prefs.favoriteColor}`}
        results={filteredExerciseResults}
        isInitialLoading={isMostPopularLoading}
        resultsMsg={
          !exerciseFilter.searchValue
            ? t('workout.mostPopularExercises')
            : t('workout.exercisesFound', {
                count: filteredExerciseResults.length,
              })
        }
      />
    </div>
  )
}
