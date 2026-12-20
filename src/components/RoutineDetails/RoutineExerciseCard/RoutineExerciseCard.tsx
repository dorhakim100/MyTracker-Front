import { Fragment, KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import CheckIcon from '@mui/icons-material/Check'
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import { Exercise, Set } from '../../../types/exercise/Exercise'
import { RootState } from '../../../store/store'
import { useShowRpe } from '../../../hooks/useShowRpe'
import { setTypeOf } from '../../../services/set/set-type'
import { SetMark } from '../../SetMark/SetMark'
import { capitalizeFirstLetter } from '../../../services/util.service'
import { ChatBubbleOutlineIcon } from '../../../CustomMui/ChatBubbleOutlineIcon/ChatBubbleOutlineIcon'
import type { User } from '../../../types/user/User'
import { MarqueeText } from '../../MarqueeText/MarqueeText'
import { BodyPartBadges } from '../../BodyPartBadge/BodyPartBadge'
import { EquipmentBadges } from '../../EquipmentBadges/EquipmentBadges'
import { CustomButton } from '../../../CustomMui/CustomButton/CustomButton'
import { ChatUnreadBadge } from '../../../CustomMui/ChatUnreadBadge/ChatUnreadBadge'
import { exerciseChatNs } from '../../ExerciseChatDialog/locals'
import { routineExerciseCardNs } from './locals'
import { useUnitPrefs } from '../../../hooks/useUnitPrefs'
import { displayWeight } from '../../../services/units/units.service'
// import { Divider } from '@mui/material'
// import { useSelector } from 'react-redux'
// import { RootState } from '../../../store/store'

interface RoutineExerciseCardProps {
  exercise: Exercise
  sets: Set[]
  onOpen: () => void
  unreadCount?: number
  hasMessages?: boolean
  onOpenChat?: () => void
  displayUser: User | null
  ownerUserId?: string
}

function formatNumber(value: number | undefined, suffix?: string) {
  if (typeof value !== 'number') return '—'
  return suffix ? `${value} ${suffix}` : `${value}`
}

function setsForSide(sets: Set[], side: 'expected' | 'actual') {
  return sets.map((set) => ({
    ...set,
    type: setTypeOf(set, side),
  }))
}

function exerciseMuscles(exercise: Exercise) {
  return [
    ...(exercise.mainMuscles || []),
    ...(exercise.secondaryMuscles || []),
    ...(exercise.muscleGroups || []),
  ]
}

export function RoutineExerciseCard({
  exercise,
  sets,
  onOpen,
  unreadCount = 0,
  hasMessages = false,
  onOpenChat,
  displayUser,
  ownerUserId,
}: RoutineExerciseCardProps) {
  // const prefs = useSelector((state: RootState) => state.systemModule.prefs)
  const showRpe = useShowRpe()
  const favoriteColor = useSelector(
    (state: RootState) => state.systemModule.prefs.favoriteColor
  )
  const { t } = useTranslation(routineExerciseCardNs)
  const { t: tChat } = useTranslation(exerciseChatNs)
  const usesRpe = Boolean(sets[0]?.rpe)
  const { weightUnit } = useUnitPrefs()
  const kg = t(weightUnit === 'lbs' ? 'lbs' : 'kg')
  const expectedSets = setsForSide(sets, 'expected')
  const actualSets = setsForSide(sets, 'actual')

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onOpen()
  }

  return (
    <article
      className='routine-exercise-card-container'
      tabIndex={0}
      aria-label={exercise.name}
      onClick={onOpen}
      onKeyDown={onKeyDown}
    >
      <div className='exercise-header'>
        {exercise.image ? (
          <img
            src={exercise.image}
            alt=''
          />
        ) : null}
        <div className='exercise-copy'>
          <MarqueeText
            variant='body1'
            className='exercise-name'
          >
            {capitalizeFirstLetter(exercise.name)}
          </MarqueeText>
          <BodyPartBadges
            muscles={exerciseMuscles(exercise)}
            size='s'
          />
          <EquipmentBadges
            equipments={exercise.equipments}
            size='s'
          />
        </div>
        {onOpenChat && (
          <div className='exercise-chat'>
            <ChatUnreadBadge
              count={unreadCount}
              hasMessages={hasMessages}
            >
              <CustomButton
                isIcon={true}
                icon={
                  <ChatBubbleOutlineIcon
                    user={displayUser}
                    ownerUserId={ownerUserId}
                  />
                }
                tooltipTitle={tChat('openChat')}
                variant='flat'
                onClick={(event) => {
                  event.stopPropagation()
                  onOpenChat()
                }}
              />
            </ChatUnreadBadge>
          </div>
        )}
      </div>
      {sets.length > 0 && (
        <div className='sets-table'>
          <Table size='small'>
            <TableHead>
              <TableRow>
                <TableCell />
                <TableCell>{t('set')}</TableCell>
                <TableCell>{t('weight')}</TableCell>
                <TableCell>{t('reps')}</TableCell>
                {showRpe && (
                  <TableCell>{usesRpe ? t('rpe') : t('rir')}</TableCell>
                )}
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {sets.map((set, index) => {
                const effort = usesRpe ? set.rpe : set.rir
                // const setNumber = set.setNumber || index + 1
                return (
                  <Fragment key={set._id || `${exercise.exerciseId}-${index}`}>
                    <TableRow
                      className={`${set.isDone ? 'set-done' : ''} ${
                        set.isDuringWorkout ? 'during-workout' : ''
                      }`}
                    >
                      <TableCell className='row-label'>
                        {t('expected')}
                      </TableCell>
                      <TableCell className='set-mark-cell'>
                        <SetMark
                          sets={expectedSets}
                          index={index}
                          set={expectedSets[index]}
                          className={favoriteColor}
                        />
                      </TableCell>
                      <TableCell>
                        {formatNumber(
                          typeof set.weight?.expected === 'number'
                            ? displayWeight(set.weight.expected, weightUnit)
                            : undefined,
                          kg
                        )}
                      </TableCell>
                      <TableCell>{formatNumber(set.reps?.expected)}</TableCell>
                      {showRpe && (
                        <TableCell>{formatNumber(effort?.expected)}</TableCell>
                      )}
                      <TableCell
                        rowSpan={2}
                        className='set-done-cell'
                      >
                        <span
                          className={`set-done-mark ${
                            set.isDone ? 'finished' : 'not-finished'
                          }`}
                          aria-label={set.isDone ? t('done') : t('notDone')}
                        >
                          {set.isDone ? (
                            <CheckIcon />
                          ) : (
                            <RadioButtonUncheckedIcon />
                          )}
                        </span>
                      </TableCell>
                    </TableRow>
                    <TableRow
                      className={`actual-row ${set.isDone ? 'set-done' : ''} ${
                        set.isDuringWorkout ? 'during-workout' : ''
                      }`}
                    >
                      <TableCell className='row-label'>{t('actual')}</TableCell>
                      <TableCell className='set-mark-cell'>
                        <SetMark
                          sets={actualSets}
                          index={index}
                          set={actualSets[index]}
                          className={favoriteColor}
                        />
                      </TableCell>
                      <TableCell>
                        {formatNumber(
                          typeof set.weight?.actual === 'number'
                            ? displayWeight(set.weight.actual, weightUnit)
                            : undefined,
                          kg
                        )}
                      </TableCell>
                      <TableCell>{formatNumber(set.reps?.actual)}</TableCell>
                      {showRpe && (
                        <TableCell>{formatNumber(effort?.actual)}</TableCell>
                      )}
                    </TableRow>
                    {/* {index < sets.length - 1 && (
                      <TableRow className='set-divider'>
                      <TableCell colSpan={4}>
                      <Divider />
                      </TableCell>
                      </TableRow>
                      )} */}
                  </Fragment>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </article>
  )
}
