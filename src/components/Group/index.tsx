import type { ComponentPropsWithRef } from 'react'

import { cx } from '../../utils'

export type GroupProps = ComponentPropsWithRef<'div'>

export function Group({ className, ...props }: GroupProps) {
  return <div role="group" {...props} className={cx('cake-group', className)} />
}
