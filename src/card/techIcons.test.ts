import { describe, expect, it } from 'vitest'
import { buildTechStackData } from '@/services/profile/schema'
import { renderTechStackCard } from './renderTechStack'
import {
  getTechBrandColor,
  hasCustomTechIcon,
  renderTechLogoSvg,
  resolveTechIconSpec,
  TECH_ICON_MAP,
} from './techIcons'

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/

describe('techIcons registry & renderer', () => {
  it('provides at least 49 curated inline brand icons with valid paths and hex colors', () => {
    const keys = Object.keys(TECH_ICON_MAP)
    expect(keys.length).toBeGreaterThanOrEqual(49)

    for (const key of keys) {
      const spec = TECH_ICON_MAP[key]!
      expect(spec.paths.length, `icon "${key}" should have at least one path`).toBeGreaterThan(0)
      for (const path of spec.paths) {
        expect(path.trim().length, `icon "${key}" path should not be empty`).toBeGreaterThan(5)
        expect(path, `icon "${key}" path should not contain XML tags`).not.toMatch(/[<>"]/)
      }
      if (spec.colorLight) {
        expect(spec.colorLight, `icon "${key}" colorLight`).toMatch(HEX_COLOR_RE)
      }
      if (spec.colorDark) {
        expect(spec.colorDark, `icon "${key}" colorDark`).toMatch(HEX_COLOR_RE)
      }

      const lightSvg = renderTechLogoSvg(key, 10, 12, 13, '#1d1d1f', 'light')
      const darkSvg = renderTechLogoSvg(key, 10, 12, 13, '#f0f6fc', 'dark')
      expect(lightSvg).toMatch(/^<g transform="translate\(10\.0, 12\.0\) scale\(0\.5417\)">/)
      expect(lightSvg).toMatch(/<\/g>$/)
      expect(darkSvg).toContain('<path ')
    }
  })

  it('resolves major backend, AI, frontend, cloud, and mobile technologies and aliases', () => {
    const expectedCustom = [
      'Swift',
      'SwiftUI',
      'Kotlin',
      'Flutter',
      'Expo',
      'React Native',
      'RN',
      'TypeScript',
      'TS',
      'JavaScript',
      'JS',
      'Next.js',
      'Vue.js',
      'Nuxt',
      'Angular',
      'Astro',
      'Vite',
      'HTML5',
      'CSS3',
      'Redux',
      'Java',
      'Spring Boot',
      'C',
      'C++',
      'cpp',
      'C#',
      'csharp',
      '.NET',
      'PHP',
      'Laravel',
      'Ruby',
      'Ruby on Rails',
      'Elixir',
      'NestJS',
      'Express',
      'FastAPI',
      'Django',
      'Go',
      'Golang',
      'Rust',
      'Python',
      'MySQL',
      'PostgreSQL',
      'pg',
      'MongoDB',
      'mongo',
      'SQLite',
      'Prisma',
      'Redis',
      'PyTorch',
      'torch',
      'TensorFlow',
      'tf',
      'OpenAI',
      'GCP',
      'Google Cloud',
      'Cloudflare',
      'Terraform',
      'Nginx',
      'Linux',
      'Kubernetes',
      'k8s',
      'GitHub',
      'GitHub Actions',
      'Unity',
    ]

    for (const label of expectedCustom) {
      expect(hasCustomTechIcon(label), `expected custom icon for "${label}"`).toBe(true)
    }

    expect(resolveTechIconSpec('Spring Boot')).toBe(TECH_ICON_MAP.spring)
    expect(resolveTechIconSpec('cpp')).toBe(TECH_ICON_MAP['c++'])
    expect(resolveTechIconSpec('k8s')).toBe(TECH_ICON_MAP.kubernetes)
    expect(resolveTechIconSpec('React Native')).toBe(TECH_ICON_MAP.react)
    expect(getTechBrandColor('PyTorch', 'light')).toBe('#EE4C2C')
    expect(getTechBrandColor('PyTorch', 'dark')).toBe('#FF6B4A')
  })

  it('falls back cleanly for unknown technology names', () => {
    expect(hasCustomTechIcon('MyCustomInternalFramework')).toBe(false)
    const svg = renderTechLogoSvg('MyCustomInternalFramework', 4, 4, 12, '#1d1d1f', 'light')
    expect(svg).toContain('#0066CC')
    expect(svg).toContain('<path ')
  })

  it('renders expanded backend & AI stack cleanly in renderTechStackCard', () => {
    const data = buildTechStackData({
      techStack:
        'Backend: Java, Spring Boot, C++, Rust | AI & Data: PyTorch, MySQL, Prisma | Infra: Terraform, Cloudflare, Nginx',
    })
    expect(data).not.toBeNull()
    const svg = renderTechStackCard(data!, { theme: 'auto' })
    expect(svg).toContain('Spring Boot')
    expect(svg).toContain('PyTorch')
    expect(svg).toContain('Terraform')
    expect(svg).not.toContain('font-weight="500"')
    expect(svg).not.toMatch(/<image[^>]+href="https?:\/\//i)
  })
})
