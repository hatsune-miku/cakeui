import {
  Children,
  type ComponentPropsWithRef,
  Fragment,
  type ReactNode,
  cloneElement,
  isValidElement,
  useSyncExternalStore,
} from 'react'

import { ComboBoxPicker } from './components/ComboBoxPicker'

import { cx } from '../../utils'

export interface ComboBoxProps extends ComponentPropsWithRef<'select'> {
  searchable?: boolean
  searchPlaceholder?: string
  emptyText?: string
}
function styleOptions(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement<{ className?: string; children?: ReactNode }>(child)) return child
    if (child.type === 'option')
      return cloneElement(child, { className: cx('cake-combobox-option', child.props.className) })
    if (child.type === 'optgroup')
      return cloneElement(child, {
        className: cx('cake-combobox-group', child.props.className),
        children: styleOptions(child.props.children),
      })
    if (child.type === Fragment) return cloneElement(child, { children: styleOptions(child.props.children) })
    return child
  })
}
// Browser capabilities are static. Hydration starts with the same native select as SSR.
function subscribe() {
  return () => {}
}
function needsPicker() {
  return (
    typeof HTMLElement.prototype.showPopover === 'function' &&
    typeof globalThis.CSS?.supports === 'function' &&
    !(CSS.supports('appearance', 'base-select') && CSS.supports('selector(::picker(select))'))
  )
}

export function ComboBox({
  searchable = false,
  searchPlaceholder,
  emptyText,
  className,
  children,
  ...props
}: ComboBoxProps) {
  const fallback = useSyncExternalStore(subscribe, needsPicker, () => false)
  if ((searchable || fallback) && !props.multiple && (props.size === undefined || props.size <= 1)) {
    return (
      <ComboBoxPicker
        {...props}
        className={className}
        searchable={searchable}
        searchPlaceholder={searchPlaceholder}
        emptyText={emptyText}
      >
        {styleOptions(children)}
      </ComboBoxPicker>
    )
  }

  return (
    <select {...props} className={cx('cake-combobox', className)}>
      {styleOptions(children)}
    </select>
  )
}
