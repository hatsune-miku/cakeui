import { createRoot } from 'react-dom/client'

import assets from 'cake-presentation:assets'

import { SlideReport, type SlideReportPage } from '@a1knla/cakeui/presentation'
import '@a1knla/cakeui/presentation/report.css'

import meta from './metadata.json'
import pages from './pages.json'

createRoot(document.getElementById('app')!).render(
  <SlideReport standalone {...meta} pages={pages as SlideReportPage[]} assets={assets} />
)
