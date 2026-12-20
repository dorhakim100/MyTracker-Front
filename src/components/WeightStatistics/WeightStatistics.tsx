import { useTranslation } from 'react-i18next'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import { useState } from 'react'
import { Typography } from '@mui/material'
import { Chevron } from '../../CustomMui/Chevron/Chevron'
import { useSelector } from 'react-redux'
import { RootState } from '../../store/store'
import { User } from '../../types/user/User'
import { WeightChart } from '../WeightChart/WeightChart'
import { BottomReachIndicator } from '../BottomReachIndicator/BottomReachIndicator'
import CustomSkeleton from '../../CustomMui/CustomSkeleton/CustomSkeleton'
import { useWeightDays, WeightDaysMode } from '../../hooks/useWeightDays'
import { CustomSelect } from '../../CustomMui/CustomSelect/CustomSelect'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { WeightDetails } from './WeightDetails/WeightDetails'
import { weightStatisticsNs } from './locals'
import './locals'
import { PressRipple } from '../../CustomMui/PressRipple/PressRipple'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import { displayWeight } from '../../services/units/units.service'

const DASH = '-'
const DAY_MODES: WeightDaysMode[] = ['logged', 'all']

function formatDay(createdAt: number) {
  return new Date(createdAt).toLocaleDateString('he')
}

export function WeightStatistics({ user }: { user: User }) {
  const { t } = useTranslation()
  const { t: tStats } = useTranslation(weightStatisticsNs)
  const { weightUnit } = useUnitPrefs()
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )
  const [mode, setMode] = useState<WeightDaysMode>('logged')
  const {
    days,
    isLoading,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useWeightDays(user._id, mode)
  const [openDate, setOpenDate] = useState<string | null>(null)
  const openDay = days.find((day) => day.date === openDate)

  return (
    <div className='weight-statistics-container'>
      <WeightChart sentUser={user} />

      <div className='days-header-row'>
        <Typography
          variant='h5'
          className='days-title bold-header'
        >
          {t('weight.weightHistory')}
        </Typography>
        <CustomSelect
          label={tStats('show')}
          values={DAY_MODES}
          value={mode}
          valueLabels={{
            logged: tStats('logged'),
            all: tStats('allDays'),
          }}
          onChange={(value) => {
            if (value === 'logged' || value === 'all') setMode(value)
          }}
          width={148}
          className={prefs.favoriteColor}
        />
      </div>

      {isLoading ? (
        <div className='days-loading'>
          <CustomSkeleton
            variant='rounded'
            height={44}
            isDarkMode={prefs.isDarkMode}
          />
          <CustomSkeleton
            variant='rounded'
            height={44}
            isDarkMode={prefs.isDarkMode}
          />
          <CustomSkeleton
            variant='rounded'
            height={44}
            isDarkMode={prefs.isDarkMode}
          />
        </div>
      ) : isError || days.length === 0 ? (
        <Typography
          variant='body2'
          className='days-empty'
        >
          {isError ? tStats('loadError') : tStats('empty')}
        </Typography>
      ) : (
        <Table className='days-table'>
          <TableHead>
            <TableRow className='days-header'>
              <TableCell align='left'>{t('date.date')}</TableCell>
              <TableCell align='center'>{t('weight.weight')}</TableCell>
              <TableCell align='center'>
                {t('bodyFat.detailsBodyFat')}
              </TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {days.map((day) => (
              <PressRipple key={day.date}>
                <TableRow
                  hover
                  className='day-row'
                  onClick={() => setOpenDate(day.date)}
                  style={{ cursor: 'none' }}
                >
                  <TableCell align='left'>
                    <Typography
                      variant='body2'
                      className='day-value'
                    >
                      {day.weight
                        ? formatDay(day.weight.createdAt)
                        : formatDay(dayStartMs(day.date))}
                    </Typography>
                  </TableCell>
                  <TableCell align='center'>
                    <Typography
                      variant='body2'
                      className='day-value'
                    >
                      {typeof day.weight?.kg === 'number' ? (
                        <>
                          {displayWeight(day.weight.kg, weightUnit)}
                          <span className='day-unit'>
                            {t(weightUnit === 'lbs' ? 'weight.lbs' : 'weight.kg')}
                          </span>
                        </>
                      ) : (
                        DASH
                      )}
                    </Typography>
                  </TableCell>
                  <TableCell align='center'>
                    <Typography
                      variant='body2'
                      className='day-value'
                    >
                      {typeof day.weight?.bodyFat === 'number' ? (
                        <>
                          {day.weight?.bodyFat}
                          <span className='day-unit'>%</span>
                        </>
                      ) : (
                        DASH
                      )}
                    </Typography>
                  </TableCell>
                  <TableCell align='center'>
                    <Chevron
                      className='day-chevron'
                      fontSize='small'
                    />
                  </TableCell>
                </TableRow>
              </PressRipple>
            ))}
          </TableBody>
        </Table>
      )}

      <BottomReachIndicator
        hasMore={Boolean(hasNextPage)}
        isLoading={isFetchingNextPage}
        onReachBottom={() => {
          fetchNextPage()
        }}
      />

      <SlideDialog
        open={Boolean(openDate)}
        onClose={() => setOpenDate(null)}
        type='full'
        title={openDate ? formatDay(dayStartMs(openDate)) : ''}
        component={
          openDate ? (
            <WeightDetails
              key={openDate}
              user={user}
              date={openDate}
              initialWeight={openDay?.weight}
              onDeleted={() => setOpenDate(null)}
            />
          ) : (
            <></>
          )
        }
      />
    </div>
  )
}

function dayStartMs(date: string) {
  return new Date(`${date}T00:00:00.000Z`).getTime()
}
