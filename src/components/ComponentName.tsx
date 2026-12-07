/** A component's name written as its JSX tag — `<Name />` — with the angle
 * brackets faded so the name reads first. Size, weight and colour come from
 * the parent. */
export default function ComponentName({ name }: { name: string }) {
  return (
    <span className="inline-flex">
      <span aria-hidden className="opacity-40">&lt;</span>
      {name}
      <span aria-hidden className="whitespace-pre opacity-40"> /&gt;</span>
    </span>
  )
}
