import type { ComponentPropsWithRef } from 'react'

import { cx } from '../../utils'

export interface FormProps extends ComponentPropsWithRef<'form'> {
  noWrap?: boolean
}

export function Form({ noWrap = false, className, ...props }: FormProps) {
  return <form {...props} className={cx('cake-form', className)} data-no-wrap={noWrap || undefined} />
}
