import { toPersianDigits } from './digits.js'

export const imageRatioLabel = ratio => ratio?.map(toPersianDigits).join(':') || ''
