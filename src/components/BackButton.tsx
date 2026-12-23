import { t } from '../i18n'

export function BackButton() {
  return (
    <button className="back" onClick={() => (history.length > 1 ? history.back() : (location.hash = '#library'))}>
      {t.library.back}
    </button>
  )
}
