import { expect, test } from 'vitest'

import { identityContext, textTargets } from '../src/components/ThemePersonalization/identity'

// Keys are persisted in ThemeConfig.components; these values were produced by the original implementation.
test('component identities keep the persisted key and position format', () => {
  document.body.innerHTML = `<div class="cake-theme" id="scope">
<section aria-label="Account"><h2>Ignored heading</h2><button class="cake-button">  Save
   changes </button><div><button class="cake-button">Edit</button></div><div><button class="cake-button">Edit</button></div></section>
<div id=":r1:"><fieldset><legend> Notifications </legend><label class="cake-switch">Email</label></fieldset></div>
<div id="billing"><div aria-label="Plan"><span class="cake-tag" title="Pro plan">Pro</span></div></div>
<dialog><div class="cake-dialog-header"><h2 class="cake-dialog-title">Rename</h2></div><input class="cake-textbox" placeholder="Name"></dialog>
<span id="label-source">Labelled area</span>
<div aria-labelledby="label-source"><button class="cake-button cake-extra">Go</button></div>
<button class="cake-button" data-cake-theme-key="hero">Hero</button>
<div class="cake-card">${'word '.repeat(80)}</div></div>`
  const scope = document.getElementById('scope')!
  const context = identityContext(scope)
  const identities = [...scope.querySelectorAll<HTMLElement>(textTargets)].map((element) => [
    context.key(element),
    context.position(element),
  ])
  expect(identities).toEqual([
    ['auto:["Account","cake-button","Save changes"]', 'SECTION:0/cake-button:0'],
    ['auto:["Account","cake-button","Edit"]', 'SECTION:0/DIV:0/cake-button:0'],
    ['auto:["Account","cake-button","Edit"]', 'SECTION:0/DIV:1/cake-button:0'],
    ['auto:["Notifications","cake-switch","Email"]', 'DIV:0/FIELDSET:0/cake-switch:0'],
    ['auto:["#billing","Plan","cake-tag","Pro plan"]', 'DIV:1/DIV:0/cake-tag:0'],
    ['auto:["Rename","cake-textbox","Name"]', 'DIALOG:0/cake-textbox:0'],
    ['auto:["Labelled area","cake-button","Go"]', 'DIV:2/cake-button:0'],
    ['key:hero', 'cake-button:0'],
    ['auto:["cake-card","' + 'word '.repeat(40) + '"]', 'cake-card:0'],
  ])
})

test('regions keep the eight innermost names and record aria-labelledby sources', () => {
  document.body.innerHTML = '<div id="scope"></div><span id="source">Source</span>'
  let parent = document.getElementById('scope')!
  for (let level = 0; level < 10; level++) {
    const section = document.createElement('section')
    section.setAttribute(level === 9 ? 'aria-labelledby' : 'aria-label', level === 9 ? 'source' : 'Level ' + level)
    parent.append(section)
    parent = section
  }
  const button = document.createElement('button')
  button.className = 'cake-button'
  button.textContent = 'Act'
  parent.append(button)
  const referenced = new Set<string>()
  const context = identityContext(document.getElementById('scope')!, referenced)
  expect(context.region(button)).toBe(
    JSON.stringify([
      'Level 2',
      'Level 3',
      'Level 4',
      'Level 5',
      'Level 6',
      'Level 7',
      'Level 8',
      'Source',
      'cake-button',
    ])
  )
  expect([...referenced]).toEqual(['source'])
})
