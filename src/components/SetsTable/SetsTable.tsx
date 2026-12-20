import * as React from 'react'
import { useTranslation } from 'react-i18next'
import Collapse from '@mui/material/Collapse'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Paper from '@mui/material/Paper'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import { Set } from '../../types/exercise/Exercise'
import { Typography } from '@mui/material'
import { SetMark } from '../SetMark/SetMark'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { ChatBubbleOutlineIcon } from '../../CustomMui/ChatBubbleOutlineIcon/ChatBubbleOutlineIcon'
import type { User } from '../../types/user/User'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { useState } from 'react'
import { showErrorMsg } from '../../services/event-bus.service'
import { ExerciseChatDialog } from '../ExerciseChatDialog/ExerciseChatDialog'
import { MessageRole } from '../../types/message/Message'
import { useChatRole } from '../../hooks/useChatRole'
import { useShowRpe } from '../../hooks/useShowRpe'
import Divider from '@mui/material/Divider'
import { AnimatedWrapper } from '../AnimatedWrapper/AnimatedWrapper'
import { capacitorService } from '../../services/capacitor.service'
import {
  ExerciseViewBy,
  getPickMetric,
  pickBestSet,
} from '../../services/set/set.helpers'
import { countsInVolume, setTypeOf } from '../../services/set/set-type'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import { displayWeight } from '../../services/units/units.service'

function Row(props: {
  sets: (Set & { exerciseId: string })[]
  mainValue: ExerciseViewBy
  onOpenChat: (exerciseId: string) => void
  canOpenChat: boolean
  divider?: boolean
  displayUser: User | null
  ownerUserId?: string
}) {
  const {
    sets,
    mainValue,
    onOpenChat,
    canOpenChat,
    divider = true,
    displayUser,
    ownerUserId,
  } = props
  const { t } = useTranslation()
  const { weightUnit } = useUnitPrefs()
  const weightLabel = t(weightUnit === 'lbs' ? 'weight.lbs' : 'weight.kg')
  const [open, setOpen] = React.useState(false)
  const showRpe = useShowRpe()
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )

  const bestSet = pickBestSet(
    sets.filter((set) => countsInVolume(setTypeOf(set))),
    getPickMetric(mainValue)
  )

  return (
    <React.Fragment>
      <AnimatedWrapper
        as='tr'
        style={{ cursor: 'none' }}
        // sx={{ '& > *': { borderBottom: 'unset' } }}
        onClick={async () => {
          const stateToSet = !open

          setOpen(stateToSet)
          if (stateToSet) capacitorService.vibrate('Light')
        }}
        className={`pointer session-row ${prefs.isDarkMode ? 'dark-mode' : ''}`}
      >
        <TableCell
          component='th'
          scope='row'
          sx={{ width: '26%', textAlign: 'start' }}
        >
          <Typography
            variant='body2'
            className='bold-header'
          >
            {sets[0].createdAt
              ? new Date(sets[0].createdAt).toLocaleDateString('he')
              : ''}
          </Typography>
        </TableCell>

        <TableCell
          align='center'
          sx={{ width: '22%' }}
        >
          <Typography
            variant='body2'
            className='bold-header'
          >
            {bestSet?.weight.actual != null
              ? `${displayWeight(bestSet.weight.actual, weightUnit)} ${weightLabel}`
              : ''}
          </Typography>
        </TableCell>
        <TableCell
          align='center'
          sx={{ width: '22%' }}
        >
          <Typography
            variant='body2'
            className='bold-header'
          >
            {bestSet?.reps.actual}
          </Typography>
        </TableCell>
        <TableCell
          className='session-row-actions-cell'
          sx={{ width: '30%' }}
        >
          <div className='session-row-actions'>
            <CustomButton
              icon={
                <ChatBubbleOutlineIcon
                  user={displayUser}
                  ownerUserId={ownerUserId}
                />
              }
              onClick={(ev) => {
                ev.stopPropagation()
                if (!canOpenChat) {
                  showErrorMsg(t('messages.error.getNotes'))
                  return
                }
                onOpenChat(sets[0].exerciseId)
              }}
              isIcon={true}
              tooltipTitle={t('exercise.viewNotes')}
              variant='flat'
            />
            <CustomButton
              icon={open ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
              isIcon={true}
              tooltipTitle={
                open ? t('exercise.collapse') : t('exercise.expand')
              }
              variant='flat'
            />
          </div>
        </TableCell>
      </AnimatedWrapper>

      <AnimatedWrapper as='tr'>
        <TableCell
          style={{
            paddingBottom: 0,
            paddingTop: 0,
            paddingRight: 0,
            paddingLeft: 0,
          }}
          colSpan={4}
        >
          <Collapse
            in={open}
            timeout='auto'
            unmountOnExit
          >
            <div className='session-sets'>
              <Table
                size='small'
                aria-label='sets'
                sx={{ tableLayout: 'fixed', width: '100%' }}
              >
                <TableHead>
                  <TableRow>
                    <TableCell
                      align='center'
                      sx={{ width: '26%' }}
                    >
                      {t('exercise.set')}
                    </TableCell>
                    <TableCell
                      align='center'
                      sx={{ width: '22%' }}
                    >
                      {t('exercise.weight')}
                    </TableCell>
                    <TableCell
                      align='center'
                      sx={{ width: '22%' }}
                    >
                      {t('exercise.reps')}
                    </TableCell>
                    {showRpe && (
                      <TableCell
                        align='center'
                        sx={{ width: '30%' }}
                      >
                        {sets[0].rpe ? t('exercise.rpe') : t('exercise.rir')}
                      </TableCell>
                    )}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {[...sets]
                    .sort((a, b) => (a.setNumber || 0) - (b.setNumber || 0))
                    .map((set, index, ordered) => (
                      <TableRow key={set._id}>
                        <TableCell
                          align='center'
                          sx={{ width: '26%' }}
                        >
                          <SetMark
                            sets={ordered}
                            index={index}
                            set={set}
                            className={prefs.favoriteColor}
                          />
                        </TableCell>
                        <TableCell
                          align='center'
                          sx={{ width: '22%' }}
                        >
                          {displayWeight(set.weight.actual || 0, weightUnit)}{' '}
                          {weightLabel}
                        </TableCell>
                        <TableCell
                          align='center'
                          sx={{ width: '22%' }}
                        >
                          {set.reps.actual}
                        </TableCell>
                        {showRpe && (
                          <TableCell
                            align='center'
                            sx={{ width: '30%' }}
                          >
                            {set.rpe?.actual ? set.rpe.actual : set.rir?.actual}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          </Collapse>
          {divider && (
            <Divider
              sx={{ marginInline: '0.5rem' }}
              className={`divider ${prefs.isDarkMode ? 'dark-mode' : ''}`}
            />
          )}
        </TableCell>
      </AnimatedWrapper>
    </React.Fragment>
  )
}
export default function SetsTable({
  groupedSets,
  mainValue = 'weight',
  workoutId,
  workoutName = '',
  exerciseName = '',
  chatRole,
  displayUser,
  ownerUserId,
}: {
  groupedSets: Record<string, (Set & { exerciseId: string })[]>
  mainValue?: ExerciseViewBy
  workoutId?: string
  workoutName?: string
  exerciseName?: string
  chatRole?: MessageRole
  displayUser: User | null
  ownerUserId?: string
}) {
  const { t } = useTranslation()
  const fallbackRole = useChatRole()
  const role = chatRole ?? fallbackRole
  const entries = Object.entries(groupedSets)
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )
  const [chatExerciseId, setChatExerciseId] = useState<string | null>(null)

  if (groupedSets)
    return (
      <>
        <TableContainer
          component={Paper}
          className={`sets-table ${prefs.isDarkMode ? 'dark-mode' : ''}`}
        >
          <Table
            aria-label='collapsible table '
            sx={{ tableLayout: 'fixed' }}
          >
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: '26%', textAlign: 'start' }}>
                  {t('exercise.date')}
                </TableCell>
                <TableCell sx={{ textAlign: 'center', width: '22%' }}>
                  {t('exercise.weight')}
                </TableCell>
                <TableCell sx={{ textAlign: 'center', width: '22%' }}>
                  {t('exercise.reps')}
                </TableCell>
                <TableCell sx={{ width: '30%' }}></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {entries.length > 0 ? (
                entries.map(([date, sets], index) => (
                  <React.Fragment key={date}>
                    <Row
                      sets={sets}
                      mainValue={mainValue}
                      onOpenChat={setChatExerciseId}
                      canOpenChat={Boolean(workoutId)}
                      divider={index !== entries.length - 1}
                      displayUser={displayUser}
                      ownerUserId={ownerUserId}
                    />
                  </React.Fragment>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4}>
                    <Typography variant='body1'>
                      {t('exercise.noPastSessionsFound')}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {workoutId && (
          <ExerciseChatDialog
            open={Boolean(chatExerciseId)}
            onClose={() => setChatExerciseId(null)}
            workoutId={workoutId}
            exerciseId={chatExerciseId || ''}
            role={role}
            exerciseName={exerciseName}
            workoutName={workoutName}
          />
        )}
      </>
    )
}
