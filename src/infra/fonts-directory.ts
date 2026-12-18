import path from 'node:path'

import { FONTS_DIRECTORY_NAME } from '@/constants/font'

import { dataDirectory } from './data-directory'

export const fontsDirectory = path.join(dataDirectory, FONTS_DIRECTORY_NAME)
