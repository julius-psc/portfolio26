import SectionTitle from '@/components/SectionTitle'

export default function Education() {
  return (
    <div className="w-full flex justify-center pt-16 px-4 sm:px-0">
      <div className="flex flex-col gap-4 w-full max-w-[520px]">

        <SectionTitle>Education</SectionTitle>

        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium tracking-[-0.01em] text-primary">University of Caen</span>
            <span className="text-xs font-medium text-primary opacity-40 tracking-[-0.01em]">2025–2026</span>
          </div>
          <span className="text-xs font-medium text-primary opacity-40 tracking-[-0.01em]">First-year coursework, BSc Computer Science</span>
        </div>

      </div>
    </div>
  )
}
