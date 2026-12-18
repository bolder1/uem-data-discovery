// Prototype: start over as a first-time admin on a brand-new tenant.
// One place, so the sidebar, the account menu and the sign-in screen agree.
import { useNavigate } from 'react-router-dom'
import { useOnboardingVariant, useTenantData, type OnboardingVariant } from './designVariant'
import { useGettingStarted } from './useGettingStarted'
import { onboardingActions } from './useOnboarding'

export function useRestartOnboarding() {
  const navigate = useNavigate()
  const [, setData] = useTenantData()
  const [, setVariant] = useOnboardingVariant()
  const { reset: resetChecklist } = useGettingStarted()
  return (variant?: OnboardingVariant) => {
    if (variant) setVariant(variant)
    onboardingActions.reset()
    resetChecklist()
    setData('empty')
    navigate('/welcome')
  }
}
