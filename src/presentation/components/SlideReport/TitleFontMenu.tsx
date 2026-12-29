import type { SlideReportFont } from './types'

import { SlideSubmenu } from '../SlideSubmenu'

export const titleFonts = ['original', 'smiley'] as const
export const fontNames: Record<SlideReportFont, string> = { original: '原字体', smiley: '得意黑' }

export function TitleFontMenu({
  value,
  onSelect,
}: {
  value: SlideReportFont
  onSelect: (value: SlideReportFont) => void
}) {
  return (
    <SlideSubmenu
      label={
        <>
          标题字体{' '}
          <span className="title-font-current" aria-hidden="true">
            {fontNames[value]}
          </span>
        </>
      }
      menuLabel="标题字体"
      backLabel="返回演示菜单"
      menuClassName="title-font-options"
    >
      {titleFonts.map((font) => (
        <button
          type="button"
          key={font}
          role="menuitemradio"
          aria-checked={value === font}
          className="menu-font-option"
          onClick={() => onSelect(font)}
        >
          <span data-font-preview={font}>
            {fontNames[font]}
            {font === 'smiley' ? ' Smiley Sans' : ''}
          </span>
          <span className="menu-check" aria-hidden="true">
            {value === font ? '✓' : ''}
          </span>
        </button>
      ))}
    </SlideSubmenu>
  )
}
