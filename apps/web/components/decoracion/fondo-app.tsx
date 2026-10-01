import { PatronCoreano } from '@lingua/ui/components/patron-coreano'

export function FondoApp() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-b from-primary/5 via-background to-accent/5" />
      <div className="animate-flotar absolute -top-24 -left-24 size-[26rem] rounded-full bg-primary/10 blur-3xl" />
      <div className="absolute top-1/3 -right-32 size-[24rem] rounded-full bg-accent/10 blur-3xl" />
      <div className="absolute -bottom-32 left-1/4 size-[28rem] rounded-full bg-primary/5 blur-3xl" />
      <PatronCoreano className="absolute inset-0 opacity-[0.05]" />
    </div>
  )
}
