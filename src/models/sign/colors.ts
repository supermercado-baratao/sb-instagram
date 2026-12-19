import { getPageTemplate, type PosterTemplate } from '@/models/poster/poster'

import { signColors } from './sign'

// A removed template falls back to the first, like an offer page's; a brand always keeps one
export const getSignTemplateColors = (
  templates: PosterTemplate[],
  templateId: string
): PosterTemplate['colors'] =>
  getPageTemplate(templates, templateId)?.colors ?? {
    primary: signColors.dark,
    accent: signColors.dark
  }
