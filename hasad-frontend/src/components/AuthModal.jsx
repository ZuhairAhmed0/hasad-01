import { useEffect, useState } from 'react'
import { LoaderCircle, Phone, TriangleExclamationPoint, User, X } from 'lucide-react'

const STATE_OPTIONS = [
  { code: 'gedaref', nameAr: 'ولاية القضارف' },
  { code: 'gezira', nameAr: 'ولاية الجزيرة' },
]

export default function AuthModal({ initialMode = 'login', defaultRole = 'farmer', onClose, onLogin, onRegister }) {
  const [mode, setMode] = useState(initialMode)
  const [form, setForm] = useState({
    name: '',
    phone: '',
    password: '',
    role: defaultRole === 'trader' ? 'TRADER' : 'FARMER',
    stateCode: 'gedaref',
    locality: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, submitting])

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (formError) setFormError(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError(null)
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await onLogin({
          phone: form.phone,
          password: form.password,
        })
      } else {
        await onRegister({
          name: form.name,
          phone: form.phone,
          password: form.password,
          role: form.role,
          stateCode: form.stateCode,
          locality: form.locality,
        })
      }
      onClose()
    } catch (error) {
      setFormError(error.message || 'ما قدرنا نكمّل تسجيل الدخول هسي.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-[#DCD7CC] bg-white">
        <div className="flex items-center justify-between border-b border-[#DCD7CC] px-5 py-4">
          <div>
            <h3 id="auth-modal-title" className="text-lg font-semibold text-[#1C1917]">
              {mode === 'login' ? 'سجّل دخولك برقم التلفون' : 'افتح حساب جديد'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="إغلاق النافذة"
            className="rounded-md border border-[#DCD7CC] p-1.5 text-[#57534E] hover:text-[#1C1917]"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        <div className="border-b border-[#DCD7CC] bg-[#FAF9F6] px-5 py-2.5">
          <div className="grid grid-cols-2 rounded-md border border-[#DCD7CC] bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setFormError(null)
              }}
              className={`rounded py-1.5 font-semibold transition-colors ${mode === 'login' ? 'bg-[#1A3C34] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
            >
              دخول
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setFormError(null)
              }}
              className={`rounded py-1.5 font-semibold transition-colors ${mode === 'register' ? 'bg-[#1A3C34] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
            >
              حساب جديد
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {formError && (
            <div className="flex items-start gap-2 rounded-md border border-[#EBD5B8] bg-[#FBF3E8] px-3 py-2.5 text-xs text-[#8A4207]">
              <TriangleExclamationPoint size={15} strokeWidth={1.75} className="mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="mb-1 block text-xs font-medium text-[#1C1917]">
                اسمك بالكامل أو اسم المغلق
              </label>
              <div className="relative">
                <User
                  size={14}
                  strokeWidth={1.75}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#57534E]"
                />
                <input
                  id="auth-name"
                  type="text"
                  required
                  minLength={2}
                  placeholder="مثلاً: الشيخ بابكر محمد"
                  value={form.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  className="w-full rounded-md border border-[#DCD7CC] bg-white py-2 pr-9 pl-3 text-sm text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-phone" className="mb-1 block text-xs font-medium text-[#1C1917]">
              رقم التلفون
            </label>
            <div className="relative">
              <Phone
                size={14}
                strokeWidth={1.75}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#57534E]"
              />
              <input
                id="auth-phone"
                type="tel"
                required
                minLength={9}
                dir="ltr"
                placeholder="0912345678"
                value={form.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white py-2 pr-9 pl-3 text-left font-mono text-sm tabular-nums text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-[#1C1917]">
              كلمة السر
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === 'register' ? 6 : 1}
              dir="ltr"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => handleChange('password', e.target.value)}
              className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-left font-mono text-sm text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
            />
          </div>

          {mode === 'register' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="auth-role" className="mb-1 block text-xs font-medium text-[#1C1917]">
                  شغلك شنو؟
                </label>
                <select
                  id="auth-role"
                  value={form.role}
                  onChange={(e) => handleChange('role', e.target.value)}
                  className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
                >
                  <option value="FARMER">مزارع / صاحب حواشة</option>
                  <option value="TRADER">تاجر / شايِل محصول</option>
                </select>
              </div>

              <div>
                <label htmlFor="auth-state" className="mb-1 block text-xs font-medium text-[#1C1917]">
                  الولاية
                </label>
                <select
                  id="auth-state"
                  value={form.stateCode}
                  onChange={(e) => handleChange('stateCode', e.target.value)}
                  className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
                >
                  {STATE_OPTIONS.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.nameAr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="auth-locality" className="mb-1 block text-xs font-medium text-[#1C1917]">
                  المحلية (اختياري — بتتملّي ليك تلقائي في الفورم)
                </label>
                <input
                  id="auth-locality"
                  type="text"
                  placeholder="مثلاً: الفاو، الفشقة، الحصاحيصا، المناقل"
                  value={form.locality}
                  onChange={(e) => handleChange('locality', e.target.value)}
                  className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#DCD7CC] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-md border border-[#DCD7CC] bg-white px-4 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917]"
            >
              تراجع
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-md bg-[#1A3C34] px-5 py-2 text-xs font-semibold text-white hover:bg-[#132E28] disabled:opacity-60"
            >
              {submitting && <LoaderCircle size={14} strokeWidth={1.75} className="animate-spin" />}
              <span>{mode === 'login' ? 'أدخل' : 'افتح الحساب'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
