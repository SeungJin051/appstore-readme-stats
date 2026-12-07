const VALID_BRANCH_CHARS_REGEX = /^[A-Za-z0-9._/-]+$/

/**
 * Validates a git branch name against `git check-ref-format --branch` constraints.
 * Returns empty string when omitted (local-only generation without push).
 */
export function validateBranchName(branch: string): string {
  const trimmed = branch.trim()
  if (trimmed === '') return ''

  if (
    !VALID_BRANCH_CHARS_REGEX.test(trimmed) ||
    trimmed === 'HEAD' ||
    trimmed === '@' ||
    trimmed.startsWith('-') ||
    trimmed.startsWith('/') ||
    trimmed.endsWith('/') ||
    trimmed.endsWith('.') ||
    trimmed.includes('//') ||
    trimmed.includes('..') ||
    trimmed.includes('@{')
  ) {
    throw new Error(`Invalid target_branch name: "${trimmed}"`)
  }

  for (const segment of trimmed.split('/')) {
    if (!segment || segment.startsWith('.') || segment.endsWith('.lock') || segment.endsWith('.')) {
      throw new Error(`Invalid target_branch name: "${trimmed}"`)
    }
  }

  return trimmed
}

export function isValidBranchName(branch: string): boolean {
  try {
    return validateBranchName(branch).length > 0
  } catch {
    return false
  }
}
