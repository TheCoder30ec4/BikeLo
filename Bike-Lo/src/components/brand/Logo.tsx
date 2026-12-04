import full from '@/assets/brand/logo-full.svg'
import horizontal from '@/assets/brand/logo-horizontal.svg'
import mark from '@/assets/brand/mark-2t.svg'

const SRC = { full, horizontal, mark } as const

export default function Logo({
  variant,
  className,
}: {
  variant: 'full' | 'horizontal' | 'mark'
  className?: string
}) {
  return <img src={SRC[variant]} alt="2TruePrice" className={className} decoding="async" />
}
