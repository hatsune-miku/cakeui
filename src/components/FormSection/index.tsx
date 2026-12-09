import { type ComponentPropsWithRef, type ReactNode, useId } from 'react'

import { cx } from '../../utils'

export interface FormSectionProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> {
  title: ReactNode
}

export function FormSection({ title, className, children, ...props }: FormSectionProps) {
  const titleId = useId()
  return (
    <section
      aria-labelledby={props['aria-label'] ? undefined : titleId}
      {...props}
      className={cx('cake-form-section', className)}
    >
      <h3 className="cake-form-section-title" id={titleId}>
        {title}
      </h3>
      {children}
    </section>
  )
}
