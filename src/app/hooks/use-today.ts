'use client'

import { useSyncExternalStore } from 'react'

import { toLocalIsoDate } from '@/models/notice/dates'

const unsubscribe = () => {}

const subscribe = () => unsubscribe

const getToday = () => toLocalIsoDate(new Date())

const getServerToday = () => null

// Null on the server, whose clock usually runs in UTC, so the date is always the browser's
export const useToday = () =>
  useSyncExternalStore(subscribe, getToday, getServerToday)
