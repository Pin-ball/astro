import type { Locale } from './locale'
import en from './messages/en.json'
import fr from './messages/fr.json'

export type Messages = typeof en

export const MESSAGES: Record<Locale, Messages> = { en, fr }
