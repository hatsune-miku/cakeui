import { useState } from 'react'
import { createRoot } from 'react-dom/client'

import { Button, CakeProvider, ComboBox, DatePicker, Dialog, Field } from '../../../../src'

import '../../../../src/styles.scss'

function Fixture() {
  const [open, setOpen] = useState(false)
  const [schedule, setSchedule] = useState(false)
  const [lastChange, setLastChange] = useState('')
  const [result, setResult] = useState('')
  return (
    <CakeProvider>
      <Button onClick={() => setOpen(true)}>Choose provider</Button>
      <output aria-label="Saved provider">{result}</output>
      <Dialog title="Provider settings" open={open} onOpenChange={setOpen}>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setResult(String(new FormData(event.currentTarget).get('provider')))
          }}
        >
          <Field label="Provider" htmlFor="provider">
            <ComboBox id="provider" searchable required name="provider" defaultValue="">
              <option value="">Choose a provider</option>
              <optgroup label="Unavailable" disabled>
                <option value="blocked">Blocked provider</option>
              </optgroup>
              <optgroup label="Available">
                {Array.from({ length: 100 }, (_, index) => (
                  <option key={index} value={`provider-${index}`}>
                    Provider {index}
                  </option>
                ))}
              </optgroup>
            </ComboBox>
          </Field>
          <Button type="submit">Save</Button>
          <Button type="reset">Reset</Button>
        </form>
      </Dialog>
      <Button onClick={() => setSchedule(true)}>Schedule</Button>
      <Dialog title="Schedule" open={schedule} onOpenChange={setSchedule}>
        <form
          aria-label="Schedule"
          onSubmit={(event) => event.preventDefault()}
          onChange={(event) => {
            const field = event.target
            if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement)
              setLastChange([field.tagName, field.name, field.value].join('/'))
          }}
        >
          <Field label="Frequency" htmlFor="frequency">
            <ComboBox id="frequency" name="frequency" defaultValue="daily">
              <option value="daily">Daily</option>
              <optgroup label="Unavailable" disabled>
                <option value="weekly">Weekly</option>
              </optgroup>
              <option hidden value="hidden">
                Hidden
              </option>
              <option value="monthly">Monthly</option>
            </ComboBox>
          </Field>
          <Field label="Start" htmlFor="start">
            <DatePicker id="start" name="start" defaultValue="2024-02-28" min="2024-01-31" max="2024-03-02" required />
          </Field>
          <Button type="reset">Reset</Button>
          <Button type="submit">Submit</Button>
          <output aria-label="Last change">{lastChange}</output>
        </form>
      </Dialog>
    </CakeProvider>
  )
}

createRoot(document.getElementById('root')!).render(<Fixture />)
