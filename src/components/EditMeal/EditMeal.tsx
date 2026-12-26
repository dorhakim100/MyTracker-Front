import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { CustomInput } from '../../CustomMui/CustomInput/CustomInput'
import { Meal } from '../../types/meal/Meal'
import { Item } from '../../types/item/Item'
import { mealService } from '../../services/meal/meal.service'
import { CustomButton } from '../../CustomMui/CustomButton/CustomButton'
import { RootState } from '../../store/store'

import Lottie from 'lottie-react'

import foodAnimation from '../../../public/food-animation.json'
import { CustomList } from '../../CustomMui/CustomList/CustomList'

import { MealItem } from '../../types/mealItem/MealItem'
import { setItem, setEditMealItem } from '../../store/actions/item.actions'
import { ItemDetails } from '../ItemDetails/ItemDetails'
import { SlideDialog } from '../SlideDialog/SlideDialog'
import { MacrosDistribution } from '../MacrosDistribution/MacrosDistribution'
import { ItemSearch } from '../ItemSearch/ItemSearch'

import { CustomStepper } from '../../CustomMui/CustomStepper/CustomStepper'
import { capitalizeFirstLetter, makeId } from '../../services/util.service'
import { DeleteAction } from '../DeleteAction/DeleteAction'
import { searchUrls } from '../../assets/config/search.urls'
import { searchTypes } from '../../assets/config/search-types'

import SearchIcon from '@mui/icons-material/Search'
import QrCode2Icon from '@mui/icons-material/QrCode2'
import { BarcodeScanner } from '../BarcodeScanner/BarcodeScanner'
import { itemService } from '../../services/item/item.service'
import { itemNameService } from '../../services/item/item-name.service'
import { getItemUnit } from '../../services/item/item-unit.service'
import {
  scaleExtraMacros,
  sumExtraMacros,
} from '../../services/macros/extra-macros.service'
import { servingsFromGrams, toPer100gMacros } from '../../types/aiLog/AiLog'
import { useUnitPrefs } from '../../hooks/useUnitPrefs'
import { displayFood } from '../../services/units/units.service'
import { replaceItemKeepingPortion } from '../../services/aiLog/aiLog.mapper'
import SwapHorizIcon from '@mui/icons-material/SwapHoriz'
import { editMealNs } from './locals'

const stages = ['name', 'items']

interface EditMealProps {
  selectedMeal?: Meal | null
  saveMeal: (meal: Meal) => void
}

export function EditMeal({ selectedMeal, saveMeal }: EditMealProps) {
  const { t, i18n } = useTranslation()
  const { foodUnit } = useUnitPrefs()
  const { t: tMeal } = useTranslation(editMealNs)
  const stagesTitles = [t('meals.mealName'), t('meals.items')]
  const stepperLabels = [tMeal('stepperName'), tMeal('stepperItems')]
  const user = useSelector(
    (stateSelector: RootState) => stateSelector.userModule.user
  )
  const prefs = useSelector(
    (stateSelector: RootState) => stateSelector.systemModule.prefs
  )
  const itemFromStore = useSelector(
    (stateSelector: RootState) => stateSelector.itemModule.item
  )
  const aiDraftItem = useSelector(
    (stateSelector: RootState) => stateSelector.itemModule.aiDraftItem
  )
  const [editMeal, setEditMeal] = useState<Meal>(
    selectedMeal ||
      ({ ...mealService.getEmptyMeal(), createdBy: user?._id } as Meal)
  )
  const [stage, setStage] = useState<string>(stages[0])
  const [direction, setDirection] = useState(1)
  const mealSnapshotRef = useRef<Item | null>(aiDraftItem || itemFromStore)

  const [isOpenModal, setIsOpenModal] = useState<boolean>(false)
  const [modalType, setModalType] = useState<'search' | 'edit' | 'scan'>(
    'search'
  )
  const [switchIndex, setSwitchIndex] = useState<number | null>(null)
  const [isSwitchSearchOpen, setIsSwitchSearchOpen] = useState(false)
  const onOpenSwitchSearch = useCallback(() => {
    setIsSwitchSearchOpen(true)
  }, [])

  const onEditMeal = (key: keyof Meal, value: string | number) => {
    const newEditMeal = { ...editMeal }
    switch (key) {
      case 'name':
        newEditMeal.name = value as string
        break
      // case 'items':
      // setEditMeal({ ...editMeal, items: value as string[] })
      // break

      default:
        break
    }

    setEditMeal(newEditMeal)
  }

  const calcNewMealMacros = useCallback((newItems: MealItem[]) => {
    const newMacros = {
      calories: newItems.reduce((acc, item) => acc + item.macros.calories, 0),
      protein: newItems.reduce((acc, item) => acc + item.macros.protein, 0),
      carbs: newItems.reduce((acc, item) => acc + item.macros.carbs, 0),
      fat: newItems.reduce((acc, item) => acc + item.macros.fat, 0),
      ...sumExtraMacros(newItems),
    }

    setEditMeal((prev) => ({ ...prev, items: newItems, macros: newMacros }))
  }, [])

  useEffect(() => {
    calcNewMealMacros(editMeal.items)
  }, [editMeal.items, calcNewMealMacros])

  useEffect(() => {
    const base = mealSnapshotRef.current
    if (!base) return
    mealSnapshotRef.current = {
      ...base,
      name: itemNameService.toLocalizedName(editMeal.name),
      items: editMeal.items,
      macros: editMeal.macros,
      image: editMeal.image || base.image,
      type: 'meal',
    }
  }, [editMeal.name, editMeal.items, editMeal.macros, editMeal.image])

  function restoreMealItem() {
    if (mealSnapshotRef.current) setItem(mealSnapshotRef.current)
  }

  const onStageChange = (targetStage: string, diff: number) => {
    if (_getDisabledNavButton(diff > 0 ? 'next' : 'previous')) return
    setDirection(diff > 0 ? 1 : -1)
    setStage(targetStage)
  }

  const onAddItem = () => {
    setIsOpenModal(true)
    setModalType('search')
  }
  const onFinish = () => {
    saveMeal(editMeal)
  }

  const onScanItem = () => {
    setIsOpenModal(true)
    setModalType('scan')
  }

  const getModelType = () => {
    switch (modalType) {
      case 'search':
        return <ItemSearch onAddToMealClick={onAddToMealClick} />
      case 'edit':
        return (
          <ItemDetails
            onAddToMealClick={onAddToMealClick}
            shouldDefaultItemMacros={true}
            onRequestSwitch={onOpenSwitchSearch}
          />
        )
      case 'scan':
        return (
          <BarcodeScanner
            onClose={onCloseItemDetails}
            onAddToMealClick={onAddToMealClick}
          />
        )
      default:
        return <ItemSearch onAddToMealClick={onAddToMealClick} />
    }
  }

  const renderStageContent = () => {
    if (stage === 'name')
      return (
        <div className='stage-container stage-name'>
          <CustomInput
            value={editMeal.name}
            onChange={(value) => onEditMeal('name', value)}
            placeholder={t('meals.mealName')}
            className={`${prefs.favoriteColor}`}
          />
          <div className='animation-container'>
            <Lottie
              animationData={foodAnimation}
              loop={false}
            />
          </div>
        </div>
      )
    if (stage === 'items')
      return (
        <div className='stage-container stage-items'>
          <MacrosDistribution
            protein={editMeal.macros.protein}
            carbs={editMeal.macros.carbs}
            fats={editMeal.macros.fat}
            hideEditAndHeader={true}
            isGoal={true}
            className={`edit-meal-macros-distribution`}
          />
          <div className='buttons-container'>
            <CustomButton
              text={t('meals.searchItem')}
              fullWidth
              onClick={onAddItem}
              icon={<SearchIcon />}
            />
            <CustomButton
              text={t('meals.scanItem')}
              fullWidth
              onClick={onScanItem}
              icon={<QrCode2Icon />}
            />
          </div>
          <div className='edit-meal-list-scroll'>
            <CustomList
              className={`edit-meal-list ${
                prefs.isDarkMode ? 'dark-mode' : ''
              }`}
              dragOffsetY={-158}
              items={editMeal.items}
              renderPrimaryText={(item) => {
                if (item.source === searchTypes.custom && !item.name)
                  return t('meals.customItem')
                return itemNameService.getItemDisplayName(
                  item.name,
                  i18n.language
                )
              }}
              renderLeft={(item) => (
                <img
                  className='item-image'
                  src={item.image || searchUrls.DEFAULT_IMAGE}
                  alt={itemNameService.getItemDisplayName(
                    item.name,
                    i18n.language
                  )}
                />
              )}
              renderSecondaryText={(item) => {
                if (item.source === searchTypes.custom)
                  return `${item.macros?.calories} kcal`
                const grams = +item.servingSize * +item.numberOfServings
                const unit = getItemUnit(item)
                if (unit === 'ml' || foodUnit !== 'oz')
                  return `${grams.toFixed(0)}${unit}`
                return `${displayFood(grams, foodUnit).toFixed(1)}oz`
              }}
              getKey={(item) =>
                item._id ||
                item.searchId ||
                itemNameService.getItemSearchText(item.name) ||
                makeId()
              }
              isSwipeable={editMeal.items.length > 1}
              renderRight={(item) => (
                <CustomButton
                  isIcon
                  size='small'
                  variant='flat'
                  icon={<SwapHorizIcon fontSize='small' />}
                  ariaLabel={tMeal('switchItem')}
                  tooltipTitle={tMeal('switchItem')}
                  onClick={(event) => {
                    event.stopPropagation()
                    onSwitchRow(item)
                  }}
                />
              )}
              renderRightSwipeActions={(item) => (
                <DeleteAction
                  item={item}
                  onDeleteItem={onDeleteItem}
                />
              )}
              isDragable={true}
              onReorder={onReorder}
              onItemClick={onSelectItem}
              noResultsMessage={t('meals.noItemsAdded')}
              // renderSecondaryText={(item) =>
              //   `${+item.servingSize * +item.numberOfServings}gr - ${
              //     item.macros?.calories
              //   } kcal`
              // }
              // renderRight={(item) => <div>{item.name}</div>}
            />
          </div>
        </div>
      )
  }

  const onDeleteItem = (item: MealItem) => {
    if (editMeal.items.length <= 1) return
    const newItems = editMeal.items.filter((i) => i.searchId !== item.searchId)
    setEditMeal({ ...editMeal, items: newItems })
  }

  function onReorder(newItems: MealItem[]) {
    setEditMeal({ ...editMeal, items: newItems })
  }

  function onSwitchRow(item: MealItem) {
    const index = editMeal.items.indexOf(item)
    if (index < 0) return
    setSwitchIndex(index)
    setIsSwitchSearchOpen(true)
  }

  function onPickSwitchItem(picked: Item) {
    if (switchIndex == null) return
    const current = editMeal.items[switchIndex]
    if (!current) return
    const next = replaceItemKeepingPortion(current, picked)
    const nextItems = editMeal.items.map((entry, index) =>
      index === switchIndex ? next : entry
    )
    calcNewMealMacros(nextItems)
    if (isOpenModal && modalType === 'edit') {
      const grams =
        (next.servingSize || 100) * (next.numberOfServings || 1) || 100
      setItem({
        ...next,
        macros: toPer100gMacros(next.macros, grams),
        servingSize: next.servingSize,
        numberOfServings: next.numberOfServings,
      } as Item)
    }
    setIsSwitchSearchOpen(false)
  }

  function onSelectItem(item: MealItem) {
    const grams =
      (item.servingSize || 100) * (item.numberOfServings || 1) || 100
    setSwitchIndex(editMeal.items.indexOf(item))
    setEditMealItem(null)
    setIsOpenModal(true)
    setModalType('edit')
    setItem({
      ...item,
      macros: _calcOriginalMacros(item),
      servingSize: 100,
      numberOfServings: servingsFromGrams(grams),
    } as Item)
  }

  function _calcOriginalMacros(item: MealItem) {
    const grams =
      (item.servingSize || 100) * (item.numberOfServings || 1) || 100
    const calories = (item.macros.calories * 100) / grams
    const protein = (item.macros.protein * 100) / grams
    const carbs = (item.macros.carbs * 100) / grams
    const fat = (item.macros.fat * 100) / grams
    return {
      calories: calories,
      protein: protein,
      carbs: carbs,
      fat: fat,
      ...scaleExtraMacros(item.macros, 100 / grams, 4),
    }
  }

  function onCloseItemDetails() {
    setEditMealItem(null)
    restoreMealItem()
    setIsOpenModal(false)
  }

  async function onAddToMealClick(item: MealItem, shouldCreateItem: boolean) {
    if (shouldCreateItem) {
      try {
        await itemService.create({
          name: itemNameService.toLocalizedName(item.name),
          macros: toPer100gMacros(
            item.macros,
            (item.servingSize || 100) * (item.numberOfServings || 1) || 100
          ),
          image: item.image,
          categories: item.categories,
          type: 'custom',
          unit: getItemUnit(item),
          searchId: item.searchId,
        })
      } catch (err) {
        console.log('err', err)
      }
    }
    try {
      const isImageNative = await itemService.isImageNative(item.searchId || '')
      if (!isImageNative && item.source !== searchTypes.meal) {
        item.image = undefined
      }
    } catch (err) {
      console.log('err', err)
    }

    const getNewItems = (item: MealItem) => {
      let newItems = []
      let hasIndex = -1
      if (item.searchId) {
        hasIndex = editMeal.items.findIndex((i) => i.searchId === item.searchId)
      } else {
        const normalizedItemMacros = {
          calories: item.macros.calories / item.numberOfServings,
          protein: item.macros.protein / item.numberOfServings,
          carbs: item.macros.carbs / item.numberOfServings,
          fat: item.macros.fat / item.numberOfServings,
        }
        hasIndex = editMeal.items.findIndex(
          (i) =>
            JSON.stringify({
              calories: i.macros.calories / i.numberOfServings,
              protein: i.macros.protein / i.numberOfServings,
              carbs: i.macros.carbs / i.numberOfServings,
              fat: i.macros.fat / i.numberOfServings,
            }) === JSON.stringify(normalizedItemMacros)
        )
        item.type = 'meal'
      }

      if (hasIndex !== -1) {
        newItems = [...editMeal.items]
        newItems[hasIndex] = item
      } else {
        if (item.searchId === '') {
          item.searchId = makeId()
          item.source = searchTypes.custom
        }
        newItems = [...editMeal.items, item]
      }

      return newItems
    }
    let newItems: MealItem[] = []
    if (item.items) {
      item.items.forEach((i) => {
        newItems.push(...getNewItems(i))
      })
    } else {
      newItems = getNewItems(item)
    }

    calcNewMealMacros(newItems)
    restoreMealItem()
    setIsOpenModal(false)
  }

  function _getDisabledNavButton(type: 'previous' | 'next') {
    if (type === 'previous' && stage === stages[0]) return true

    if (type === 'next') {
      if (stage === stages[stages.length - 1]) return true

      switch (stage) {
        case 'name':
          if (!editMeal.name) return true
          break
        case 'items':
          if (!editMeal.items.length) return true
          break

        default:
          break
      }
    }
    return false
  }

  const getStageTitle = (stage: string) => {
    switch (stage) {
      case 'name':
        return t('meals.mealName')
      case 'items':
        return editMeal.name
      default:
        return capitalizeFirstLetter(stage)
    }
  }

  const getIsNextDisabled = (stage: string) => {
    if (stage === 'name') return !editMeal.name
    if (stage === 'items') return !editMeal.items.length
    return false
  }

  return (
    <div className='page-container edit-meal-container'>
      <CustomStepper
        stages={stages}
        activeStage={stage}
        onStageChange={onStageChange}
        renderStage={renderStageContent}
        direction={direction}
        onFinish={onFinish}
        finishText={t('common.save')}
        title={getStageTitle}
        getIsNextDisabled={getIsNextDisabled}
        stagesTitles={stagesTitles}
        stepperLabels={stepperLabels}
      />
      <SlideDialog
        open={isOpenModal}
        onClose={onCloseItemDetails}
        component={getModelType()}
        title={t('meals.item')}
        type={modalType === 'scan' ? 'half' : 'full'}
      />
      <SlideDialog
        open={isSwitchSearchOpen}
        onClose={() => setIsSwitchSearchOpen(false)}
        component={
          isSwitchSearchOpen ? (
            <ItemSearch onPickItem={onPickSwitchItem} />
          ) : (
            <></>
          )
        }
        title={tMeal('switchItem')}
        type='full'
      />
    </div>
  )
}
