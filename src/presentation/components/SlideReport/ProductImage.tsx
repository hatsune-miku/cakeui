import { useState } from 'react'

import type { SlideReportPage as Page } from './types'

import { SlideImage } from '../SlideImage'

function percent(value: string | undefined, fallback: number) {
  const number = value?.trim() ? Number(value) : NaN
  return Number.isFinite(number) ? Math.max(0, Math.min(100, number)) : fallback
}

export function ProductImage({
  page,
  src,
  onImage,
}: {
  src: string
  page: Extract<Page, { type: 'visual' }>
  onImage: () => void
}) {
  const [ratio, setRatio] = useState(1.12)
  const button = (
    <button type="button" className="product-image-button" onClick={onImage} aria-label={'放大：' + page.imageAlt}>
      <SlideImage
        src={src}
        alt={page.imageAlt}
        fit="contain"
        onLoad={(event) => {
          const image = event.currentTarget
          if (image.naturalWidth && image.naturalHeight) setRatio(image.naturalWidth / image.naturalHeight)
        }}
      />
    </button>
  )
  if (!page.imageCalloutTitle) return button

  // The screenshot occupies the left 56% of the annotation canvas, without cropping.
  const width = Math.min(560, ratio * 500)
  const height = width / ratio
  const left = (560 - width) / 2
  const top = (500 - height) / 2
  const x = left + (width * percent(page.imageCalloutX, 50)) / 100
  const y = top + (height * percent(page.imageCalloutY, 50)) / 100
  return (
    <div className="image-annotation-stage">
      {button}
      <svg className="image-annotation-line" viewBox="0 0 1000 500" aria-hidden="true">
        <path d={`M ${x + 20} ${y} H 585 V 65 H 615`} />
        <rect x={x - 23} y={y - 15} width="46" height="30" rx="7" />
      </svg>
      <aside className="image-callout" aria-label={page.imageCalloutTitle}>
        <h3>{page.imageCalloutTitle}</h3>
        {page.imageCalloutItems?.map((text, index) => (
          <p key={index}>{text}</p>
        ))}
      </aside>
    </div>
  )
}
