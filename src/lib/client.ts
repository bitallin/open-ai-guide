export type Entry = {
  uid: string
  title: string
  href: string
  kind: string
  summary: string
  aliases: string[]
  context?: string
  stages?: string[]
  focuses?: { id: string; label: string; key: string }[]
  pages?: number
}
export const root = document.querySelector<HTMLDialogElement>('#search')!.dataset.base!
let pending: Promise<{ entries: Entry[]; topics: Entry[] }> | undefined
export function catalog(): Promise<{ entries: Entry[]; topics: Entry[] }> {
  return (pending ??= fetch(root + 'catalog.json')
    .then((response) => response.json())
    .catch((error) => {
      pending = undefined
      throw error
    }))
}
