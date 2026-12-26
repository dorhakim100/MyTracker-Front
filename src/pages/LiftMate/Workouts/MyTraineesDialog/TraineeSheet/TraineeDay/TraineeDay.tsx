import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DayController } from '../../../../../../components/DayController/DayController'
import { StatsCarousel } from '../../../../../../components/StatsCarousel/StatsCarousel'
import { CaloriesProgress } from '../../../../../../components/CaloriesProgress/CaloriesProgress'
import { MacrosProgress } from '../../../../../../components/MacrosProgress/MacrosProgress'
import { ExtraMacrosProgress } from '../../../../../../components/ExtraMacrosProgress/ExtraMacrosProgress'
import { MacrosDistribution } from '../../../../../../components/MacrosDistribution/MacrosDistribution'
import { MealCard } from '../../../../../../components/MealCard/MealCard'
import { dayService } from '../../../../../../services/day/day.service'
import {
  standingDayGoal,
  withStandingExtras,
} from '../../../../../../services/day/day-goal.service'
import {
  getExtraMacroEntries,
  getTrackedMacros,
} from '../../../../../../services/macros/extra-macros.service'
import {
  getDateFromISO,
  getPercentage,
} from '../../../../../../services/util.service'
import { getMeals } from '../../../../../../assets/config/meals'
import { DAY_IN_MS } from '../../../../../../assets/config/times'
import { showErrorMsg } from '../../../../../../services/event-bus.service'
import { User } from '../../../../../../types/user/User'
import { LoggedToday } from '../../../../../../types/loggedToday/LoggedToday'

interface TraineeDayProps {
  trainee: User
  showMacros: boolean
  showDiary: boolean
}

export function TraineeDay({
  trainee,
  showMacros,
  showDiary,
}: TraineeDayProps) {
  const { t } = useTranslation()
  const [selectedDay, setSelectedDay] = useState(new Date())
  const [day, setDay] = useState<LoggedToday | null>(null)
  const selectedDate = getDateFromISO(selectedDay.toISOString())
  const isToday = selectedDate === getDateFromISO(new Date().toISOString())

  useEffect(() => {
    loadDay()
  }, [trainee._id, selectedDate])

  async function loadDay() {
    try {
      // The lookup returns log ids only. The full logs come with the day itself.
      const foundDay = await dayService.findDay(trainee._id, selectedDate)
      const nextDay =
        foundDay?._id && (await dayService.getById(foundDay._id, null))
      setDay(
        nextDay || {
          date: selectedDate,
          logs: [],
          calories: 0,
        },
      )
    } catch {
      showErrorMsg(t('messages.error.getDiary'))
    }
  }

  const targets = useMemo(() => {
    const standing = standingDayGoal(trainee.currGoal)
    if (day?.dayGoal) return withStandingExtras(day.dayGoal, standing)
    return standing
  }, [day, trainee.currGoal])

  const macros = useMemo(() => {
    const logs = day?.logs || []
    let protein = 0
    let carbs = 0
    let fats = 0
    for (const log of logs) {
      protein += log.macros.protein
      carbs += log.macros.carbs
      fats += log.macros.fat
    }
    return {
      protein: {
        percentage: getPercentage(protein, targets.protein),
        gram: targets.protein,
        current: protein,
      },
      carbs: {
        percentage: getPercentage(carbs, targets.carbs),
        gram: targets.carbs,
        current: carbs,
      },
      fats: {
        percentage: getPercentage(fats, targets.fat),
        gram: targets.fat,
        current: fats,
      },
    }
  }, [day, targets])

  const extraMacros = getExtraMacroEntries(
    getTrackedMacros(trainee),
    day?.logs || [],
    targets,
  )

  const calories = day?.calories || 0
  const meals = getMeals(t)

  return (
    <div className='trainee-day'>
      <DayController
        selectedDay={selectedDay}
        selectedDayDate={selectedDate}
        isToday={isToday}
        onDayChange={(diff) =>
          setSelectedDay(new Date(selectedDay.getTime() + diff * DAY_IN_MS))
        }
        onDateChange={(date) => setSelectedDay(new Date(date))}
        datePickerVariant='flat'
      />

      {showMacros && (
        <StatsCarousel
          storageKey={`trainee-day-${trainee._id}`}
          items={[
            <CaloriesProgress
              key='calories'
              percentageValue={
                targets.calories ? calories / targets.calories : 0
              }
              current={calories}
              goal={targets.calories}
              isEditButton={false}
            />,
            <MacrosProgress
              key='macros-progress'
              protein={macros.protein}
              carbs={macros.carbs}
              fats={macros.fats}
              isEditButton={false}
            />,
            ...(extraMacros.length
              ? [
                  <ExtraMacrosProgress
                    key='extra-macros-progress'
                    entries={extraMacros}
                    isEditButton={false}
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
              hideEditAndHeader={true}
            />,
          ]}
        />
      )}

      {showDiary && (
        <div className='trainee-day-meals'>
          {meals.map((meal) => {
            const mealLogs =
              day?.logs?.filter(
                (log) => log.meal.toLowerCase() === meal.period,
              ) || []
            const caloriesToSet = mealLogs.reduce(
              (sum, log) => sum + log.macros.calories,
              0,
            )
            return (
              <MealCard
                key={meal.period}
                meal={meal}
                caloriesToSet={caloriesToSet}
                showEmptyCardAddButton={false}
                isAddButton={false}
                logsToShow={mealLogs}
                noEdit={true}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
