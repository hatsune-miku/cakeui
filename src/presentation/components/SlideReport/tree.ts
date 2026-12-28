export interface TreeItem<T> {
  page: T
  parent?: TreeItem<T>
  children: TreeItem<T>[]
  ancestors: TreeItem<T>[]
  path: number[]
  index: number
}

/** Normalize parent references into a forest and its preorder traversal. */
export function buildTree<T extends { id: string; parentId?: string }>(pages: readonly T[]) {
  const byId = new Map<string, TreeItem<T>>()
  for (const page of pages) {
    if (!page.id.trim()) throw new Error('Slide ID is empty')
    if (byId.has(page.id)) throw new Error('Duplicate slide ID: ' + page.id)
    byId.set(page.id, { page, children: [], ancestors: [], path: [], index: -1 })
  }
  const roots: TreeItem<T>[] = []
  for (const item of byId.values()) {
    const parentId = item.page.parentId
    if (parentId !== undefined) {
      const parent = byId.get(parentId)
      if (!parent) throw new Error('Unknown parent: ' + parentId)
      item.parent = parent
      parent.children.push(item)
    } else roots.push(item)
  }
  // Check every node, including cycles disconnected from all roots.
  const checked = new Set<TreeItem<T>>()
  for (const item of byId.values()) {
    const chain = new Set<TreeItem<T>>()
    let cursor: TreeItem<T> | undefined = item
    while (cursor && !checked.has(cursor)) {
      if (chain.has(cursor)) throw new Error('Cyclic slide ancestry: ' + cursor.page.id)
      chain.add(cursor)
      cursor = cursor.parent
    }
    for (const node of chain) checked.add(node)
  }
  const order: TreeItem<T>[] = []
  function visit(items: TreeItem<T>[], ancestors: TreeItem<T>[], path: number[]) {
    items.forEach((item, i) => {
      item.ancestors = ancestors
      item.path = [...path, i + 1]
      item.index = order.length
      order.push(item)
      visit(item.children, [...ancestors, item], item.path)
    })
  }
  visit(roots, [], [])
  return { roots, order, byId }
}

export function treeNumber(item: { path: number[] }) {
  return item.path.map((part, i) => (i ? String(part) : String(part).padStart(2, '0'))).join('.')
}

/** Horizontal movement never leaves a sibling group; explicit controls can enter or leave a branch. */
export function layerNavigation<T>(item: TreeItem<T>, roots: TreeItem<T>[]) {
  const siblings = item.parent?.children ?? roots
  const position = siblings.indexOf(item)
  return {
    siblings,
    previous: siblings[position - 1],
    next: siblings[position + 1],
    parent: item.parent,
    child: item.children[0],
  }
}
