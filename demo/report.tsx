import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import meta from '../presentation-toolkit/example/report/metadata.json'
import pages from '../presentation-toolkit/example/report/pages.json'
import route from '../presentation-toolkit/example/report/route.svg'
import { SlideReport, type SlideReportPage } from '../src/presentation'

import '../src/presentation/report.scss'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SlideReport standalone {...meta} pages={pages as SlideReportPage[]} assets={{ route }} />
  </StrictMode>
)
